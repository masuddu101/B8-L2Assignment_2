import { RequestHandler } from "express";
import { ZodType, ZodError } from "zod";
import { AppError, FieldError } from "../utils/app-error";

interface Schemas {
  params?: ZodType;
  query?: ZodType;
  body?: ZodType;
}

function toFieldErrors(error: ZodError, fallbackField: string): FieldError[] {
  return error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join(".") : fallbackField,
    message: issue.message,
  }));
}

export const validate =
  (schemas: Schemas): RequestHandler =>
  (req, _res, next) => {
    const errors: FieldError[] = [];

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) errors.push(...toFieldErrors(result.error, "params"));
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) errors.push(...toFieldErrors(result.error, "query"));
    }

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body ?? {});
      if (!result.success) {
        errors.push(...toFieldErrors(result.error, "body"));
      } else {
        req.body = result.data;
      }
    }

    if (errors.length > 0) {
      return next(new AppError(400, "Validation Error", errors));
    }
    next();
  };
