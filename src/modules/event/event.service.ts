import { withTransaction } from "../../config/db";
import { AppError } from "../../utils/app-error";
import { eventRepository } from "./event.repository";
import { CreateEventInput, UpdateEventInput } from "./event.schema";

export const eventService = {
  create(input: CreateEventInput, organizerId: number) {
    return eventRepository.create(input, organizerId);
  },

  list(search?: string) {
    return eventRepository.findAll(search || undefined);
  },

  async getById(id: number) {
    const event = await eventRepository.findByIdWithOrganizer(id);
    if (!event) throw new AppError(404, "Event not found");

    // Keep the documented key order: organizer sits before the timestamps.
    const { organizer, created_at, updated_at, ...rest } = event;
    return { ...rest, organizer, created_at, updated_at };
  },

  update(id: number, userId: number, input: UpdateEventInput) {
    return withTransaction(async (client) => {
      const event = await eventRepository.findByIdForUpdate(client, id);
      if (!event) throw new AppError(404, "Event not found");
      if (event.organizer_id !== userId) {
        throw new AppError(403, "You are not allowed to modify this event");
      }

      let availableSeats: number | undefined;
      if (input.total_seats !== undefined) {
        const sold = await eventRepository.countConfirmedTickets(client, id);
        availableSeats = input.total_seats - sold;
        if (availableSeats < 0) {
          throw new AppError(
            400,
            "Total seats cannot be lower than the number of tickets already sold",
          );
        }
      }

      return eventRepository.update(client, id, input, availableSeats);
    });
  },

  delete(id: number, userId: number) {
    return withTransaction(async (client) => {
      const event = await eventRepository.findByIdForUpdate(client, id);
      if (!event) throw new AppError(404, "Event not found");
      if (event.organizer_id !== userId) {
        throw new AppError(403, "You are not allowed to delete this event");
      }

      const confirmed = await eventRepository.countConfirmedBookings(client, id);
      if (confirmed > 0) {
        throw new AppError(400, "Cannot delete an event that has confirmed bookings");
      }

      await eventRepository.delete(client, id);
    });
  },
};
