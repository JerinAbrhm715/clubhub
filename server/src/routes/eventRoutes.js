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

const router = express.Router();

router.route("/").get(getEvents).post(createEvent);
router.route("/:id").get(getEventById).patch(updateEvent).delete(deleteEvent);
router.route("/:id/register").post(registerForEvent);
router.route("/:id/registrations").get(getEventRegistrations);

export default router;