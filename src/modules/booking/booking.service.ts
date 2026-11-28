import { withTransaction } from "../../config/db";
import { AppError } from "../../utils/app-error";
import { eventRepository } from "../event/event.repository";
import { bookingRepository } from "./booking.repository";
import { CreateBookingInput } from "./booking.schema";

export const bookingService = {
  create(input: CreateBookingInput, userId: number) {
    return withTransaction(async (client) => {
      // Row lock on the event prevents two concurrent bookings from overselling.
      const event = await eventRepository.findByIdForUpdate(client, input.event_id);
      if (!event) throw new AppError(404, "Event not found");

      if (event.organizer_id === userId) {
        throw new AppError(403, "Organizers cannot book tickets for their own events");
      }

      if (event.date.getTime() < Date.now()) {
        throw new AppError(400, "Cannot book tickets for an event that has already passed");
      }

      if (event.available_seats < input.tickets_booked) {
        throw new AppError(400, "Insufficient available seats for this event");
      }

      await eventRepository.adjustAvailableSeats(client, event.id, -input.tickets_booked);

      return bookingRepository.create(
        client,
        event.id,
        userId,
        input.tickets_booked,
        event.price,
      );
    });
  },

  listForUser(userId: number) {
    return bookingRepository.findByAttendee(userId);
  },

  cancel(bookingId: number, userId: number) {
    return withTransaction(async (client) => {
      const booking = await bookingRepository.findByIdForUpdate(client, bookingId);
      if (!booking) throw new AppError(404, "Booking not found");
      if (booking.attendee_id !== userId) {
        throw new AppError(403, "You are not allowed to cancel this booking");
      }
      if (booking.status === "cancelled") {
        throw new AppError(409, "Booking is already cancelled");
      }

      const event = await eventRepository.findByIdForUpdate(client, booking.event_id);
      if (!event) throw new AppError(404, "Event not found");
      if (event.date.getTime() < Date.now()) {
        throw new AppError(
          400,
          "Booking cannot be cancelled because the event has already started",
        );
      }

      const cancelled = await bookingRepository.markCancelled(client, booking.id);
      await eventRepository.adjustAvailableSeats(client, event.id, booking.tickets_booked);
      return cancelled;
    });
  },
};
