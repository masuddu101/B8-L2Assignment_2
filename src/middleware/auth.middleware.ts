import { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { AppError } from "../utils/app-error";
import { UserRole } from "../types/express";

const ROLES: readonly string[] = ["attendee", "organizer"];

function extractToken(header: string | undefined): string | null {
  if (!header) return null;
  const value = header.trim();
  if (value === "") return null;
  const bearer = /^Bearer\s+(.+)$/i.exec(value);
  return (bearer ? bearer[1] : value).trim() || null;
}

/** Accepts both `Authorization: Bearer <token>` and `Authorization: <token>`. */
export const authenticate: RequestHandler = (req, _res, next) => {
  const token = extractToken(req.headers.authorization);
  if (!token) {
    return next(new AppError(401, "Authentication required: token is missing"));
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
    if (
      typeof decoded === "string" ||
      typeof decoded.id !== "number" ||
      typeof decoded.role !== "string" ||
      !ROLES.includes(decoded.role)
    ) {
      return next(new AppError(401, "Invalid token payload"));
    }
    req.user = { id: decoded.id, role: decoded.role as UserRole };
    next();
  } catch {
    next(new AppError(401, "Invalid or expired token"));
  }
};

export const authorize =
  (...roles: UserRole[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, "Authentication required"));
    }
    if (!roles.includes(req.user.role)) {
      return next(
        new AppError(403, "You do not have permission to perform this action"),
      );
    }
    next();
  };
