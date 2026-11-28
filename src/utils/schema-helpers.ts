import { z } from "zod";

const typeError = (expected: string) => (issue: { input?: unknown }) =>
  issue.input === undefined ? "Is required" : `Must be ${expected}`;

export const requiredString = (max: number) =>
  z
    .string({ error: typeError("a string") })
    .trim()
    .min(1, "Cannot be empty")
    .max(max, `Must be at most ${max} characters`);

export const positiveInt = (max: number) =>
  z
    .number({ error: typeError("a number") })
    .int("Must be an integer")
    .min(1, "Must be at least 1")
    .max(max, `Must be at most ${max}`);

export const priceNumber = z
  .number({ error: typeError("a number") })
  .min(0, "Must be 0 or greater")
  .max(99999999.99, "Must be at most 99999999.99")
  .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-7, {
    message: "Must have at most 2 decimal places",
  });

export const isoDate = z
  .string({ error: typeError("a date string") })
  .trim()
  .refine((v) => /^\d{4}-\d{2}-\d{2}/.test(v) && !Number.isNaN(Date.parse(v)), {
    message: "Must be a valid date (ISO 8601)",
  })
  .transform((v) => new Date(v).toISOString());

/** Path parameter `:id` – a positive 32-bit integer. */
export const idParamSchema = z.object({
  id: z
    .string()
    .regex(/^[1-9]\d{0,9}$/, "Must be a positive integer")
    .refine((v) => Number(v) <= 2147483647, "Must be a positive integer"),
});
