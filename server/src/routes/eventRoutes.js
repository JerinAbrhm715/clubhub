import express from "express";
import {
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  registerForEvent,
  getEventRegistrations,
} from "../controllers/eventController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = express.Router();

router
  .route("/")
  .get(getEvents)
  .post(protect, authorize("organizer", "admin"), createEvent);

router
  .route("/:id")
  .get(getEventById)
  .patch(protect, authorize("organizer", "admin"), updateEvent)
  .delete(protect, authorize("organizer", "admin"), deleteEvent);

router.route("/:id/register").post(registerForEvent);

router
  .route("/:id/registrations")
  .get(protect, authorize("organizer", "admin"), getEventRegistrations);

export default router;