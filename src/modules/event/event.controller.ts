import { Request, Response } from "express";
import { AppError } from "../../utils/app-error";
import { sendSuccess } from "../../utils/response";
import { eventService } from "./event.service";

function currentUserId(req: Request): number {
  if (!req.user) throw new AppError(401, "Authentication required");
  return req.user.id;
}

export const eventController = {
  async create(req: Request, res: Response) {
    const event = await eventService.create(req.body, currentUserId(req));
    sendSuccess(res, 201, "Event created successfully", event);
  },

  async list(req: Request, res: Response) {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const events = await eventService.list(search);
    sendSuccess(res, 200, "Events retrieved successfully", events);
  },

  async getById(req: Request, res: Response) {
    const event = await eventService.getById(Number(req.params.id));
    sendSuccess(res, 200, "Event retrieved successfully", event);
  },

  async update(req: Request, res: Response) {
    const event = await eventService.update(
      Number(req.params.id),
      currentUserId(req),
      req.body,
    );
    sendSuccess(res, 200, "Event updated successfully", event);
  },

  async remove(req: Request, res: Response) {
    await eventService.delete(Number(req.params.id), currentUserId(req));
    sendSuccess(res, 200, "Event deleted successfully", null);
  },
};
