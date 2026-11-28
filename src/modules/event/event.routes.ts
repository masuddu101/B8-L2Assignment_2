import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { idParamSchema } from "../../utils/schema-helpers";
import { eventController } from "./event.controller";
import {
  createEventSchema,
  listEventsQuerySchema,
  updateEventSchema,
} from "./event.schema";

const router = Router();

router.get("/", validate({ query: listEventsQuerySchema }), eventController.list);
router.get("/:id", validate({ params: idParamSchema }), eventController.getById);

router.post(
  "/",
  authenticate,
  authorize("organizer"),
  validate({ body: createEventSchema }),
  eventController.create,
);

router.patch(
  "/:id",
  authenticate,
  authorize("organizer"),
  validate({ params: idParamSchema, body: updateEventSchema }),
  eventController.update,
);

router.delete(
  "/:id",
  authenticate,
  authorize("organizer"),
  validate({ params: idParamSchema }),
  eventController.remove,
);

export default router;
