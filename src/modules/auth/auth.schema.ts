import { z } from "zod";
import { requiredString } from "../../utils/schema-helpers";

const emailField = z
  .string({
    error: (issue) =>
      issue.input === undefined ? "Is required" : "Must be a string",
  })
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Must be a valid email address" }));

export const signupSchema = z.object({
  name: requiredString(255),
  email: emailField,
  password: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Is required" : "Must be a string",
    })
    .min(6, "Must be at least 6 characters")
    .max(72, "Must be at most 72 characters"),
  role: z
    .enum(["attendee", "organizer"], {
      error: "Must be either 'attendee' or 'organizer'",
    })
    .optional(),
});

export const loginSchema = z.object({
  email: emailField,
  password: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "Is required" : "Must be a string",
    })
    .min(1, "Is required"),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
