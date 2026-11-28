import type { IncomingMessage, ServerResponse } from "http";
import app from "../src/app";
import { initDb } from "../src/config/db";


let ready: Promise<void> | null = null;

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  try {
    ready ??= initDb();
    await ready;
  } catch (err) {
    ready = null;
    console.error("Database initialisation failed:", err);
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ success: false, message: "Internal server error" }));
    return;
  }
  app(req, res);
}