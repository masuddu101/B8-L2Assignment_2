import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { idParamSchema } from "../../utils/schema-helpers";
import { bookingController } from "./booking.controller";
import { createBookingSchema } from "./booking.schema";

const router = Router();

router.use(authenticate);

router.post("/", validate({ body: createBookingSchema }), bookingController.create);
router.get("/", bookingController.list);
router.patch(
  "/:id/cancel",
  validate({ params: idParamSchema }),
  bookingController.cancel,
);

export default router;
