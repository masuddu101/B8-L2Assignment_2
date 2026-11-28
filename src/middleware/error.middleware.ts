import { ErrorRequestHandler, RequestHandler } from "express";
import { AppError } from "../utils/app-error";

interface HttpLikeError {
  status?: number;
  statusCode?: number;
  type?: string;
}

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

// Express recognises error handlers by their 4-parameter signature.
export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof AppError) {
    const body: Record<string, unknown> = {
      success: false,
      message: err.message,
    };
    if (err.errors && err.errors.length > 0) body.errors = err.errors;
    res.status(err.statusCode).json(body);
    return;
  }

  const httpErr = (typeof err === "object" && err !== null ? err : {}) as HttpLikeError;

  // Malformed JSON body (body-parser)
  if (httpErr.type === "entity.parse.failed") {
    res.status(400).json({
      success: false,
      message: "Invalid JSON in request body",
    });
    return;
  }

  // Other client errors raised by Express/body-parser (e.g. payload too large)
  const status = httpErr.status ?? httpErr.statusCode;
  if (typeof status === "number" && status >= 400 && status < 500) {
    res.status(status).json({ success: false, message: "Bad request" });
    return;
  }

  console.error("Unhandled error:", err);
  res.status(500).json({ success: false, message: "Internal server error" });
};
