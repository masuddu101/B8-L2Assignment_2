import bcrypt from "bcrypt";
import jwt, { SignOptions } from "jsonwebtoken";
import { env } from "../../config/env";
import { AppError } from "../../utils/app-error";
import { PG_UNIQUE_VIOLATION, isPgError } from "../../utils/pg-error";
import { authRepository, PublicUser } from "./auth.repository";
import { LoginInput, SignupInput } from "./auth.schema";

const SALT_ROUNDS = 10;
// Used to keep response time similar when the email does not exist.
const DUMMY_HASH = bcrypt.hashSync("eventhive-dummy-password", SALT_ROUNDS);

const INVALID_CREDENTIALS = "Invalid email or password";

export const authService = {
  async signup(input: SignupInput): Promise<PublicUser> {
    const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
    try {
      return await authRepository.create(
        input.name,
        input.email,
        passwordHash,
        input.role ?? "attendee",
      );
    } catch (err) {
      if (isPgError(err, PG_UNIQUE_VIOLATION)) {
        throw new AppError(409, "Email already registered");
      }
      throw err;
    }
  },

  async login(input: LoginInput) {
    const user = await authRepository.findByEmail(input.email);
    const hash = user ? user.password : DUMMY_HASH;
    const matches = await bcrypt.compare(input.password, hash);

    if (!user || !matches) {
      throw new AppError(401, INVALID_CREDENTIALS);
    }

    const token = jwt.sign({ id: user.id, role: user.role }, env.JWT_SECRET, {
      algorithm: "HS256",
      expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
    });

    return {
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    };
  },
};
