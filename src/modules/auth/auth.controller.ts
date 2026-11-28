import { Request, Response } from "express";
import { sendSuccess } from "../../utils/response";
import { authService } from "./auth.service";

export const authController = {
  async signup(req: Request, res: Response) {
    const user = await authService.signup(req.body);
    sendSuccess(res, 201, "User registered successfully", user);
  },

  async login(req: Request, res: Response) {
    const result = await authService.login(req.body);
    sendSuccess(res, 200, "Login successful", result);
  },
};
