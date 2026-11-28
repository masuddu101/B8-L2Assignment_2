import { z } from "zod";
import { positiveInt } from "../../utils/schema-helpers";

export const createBookingSchema = z.object({
  event_id: positiveInt(2147483647),
  tickets_booked: positiveInt(2147483647),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
