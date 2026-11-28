import { Request, Response } from "express";
import { AppError } from "../../utils/app-error";
import { sendSuccess } from "../../utils/response";
import { bookingService } from "./booking.service";

function currentUserId(req: Request): number {
  if (!req.user) throw new AppError(401, "Authentication required");
  return req.user.id;
}

export const bookingController = {
  async create(req: Request, res: Response) {
    const booking = await bookingService.create(req.body, currentUserId(req));
    sendSuccess(res, 201, "Tickets booked successfully", booking);
  },

  async list(req: Request, res: Response) {
    const bookings = await bookingService.listForUser(currentUserId(req));
    sendSuccess(res, 200, "Bookings retrieved successfully", bookings);
  },

  async cancel(req: Request, res: Response) {
    const booking = await bookingService.cancel(
      Number(req.params.id),
      currentUserId(req),
    );
    sendSuccess(res, 200, "Booking cancelled successfully", booking);
  },
};
