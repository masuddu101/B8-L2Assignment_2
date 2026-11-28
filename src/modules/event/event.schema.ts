import { z } from "zod";
import {
  isoDate,
  positiveInt,
  priceNumber,
  requiredString,
} from "../../utils/schema-helpers";

const eventShape = {
  title: requiredString(255),
  description: requiredString(10000),
  category: requiredString(100),
  date: isoDate,
  location: requiredString(500),
  total_seats: positiveInt(1_000_000),
  price: priceNumber,
};

export const createEventSchema = z.object(eventShape);

export const updateEventSchema = z
  .object(eventShape)
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided",
  });

export const listEventsQuerySchema = z.object({
  search: z.string({ error: "Must be a string" }).trim().optional(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type ListEventsQuery = z.infer<typeof listEventsQuerySchema>;
