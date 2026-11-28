import { pool } from "../../config/db";
import { UserRole } from "../../types/express";

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

export interface UserRow extends PublicUser {
  password: string;
}

export const authRepository = {
  async create(
    name: string,
    email: string,
    passwordHash: string,
    role: UserRole,
  ): Promise<PublicUser> {
    const { rows } = await pool.query<PublicUser>(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, created_at, updated_at`,
      [name, email, passwordHash, role],
    );
    return rows[0];
  },

  async findByEmail(email: string): Promise<UserRow | null> {
    const { rows } = await pool.query<UserRow>(
      `SELECT id, name, email, password, role, created_at, updated_at
       FROM users WHERE email = $1`,
      [email],
    );
    return rows[0] ?? null;
  },
};
