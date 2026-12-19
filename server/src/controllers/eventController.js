import Event from "../models/Event.js";
import Registration from "../models/Registration.js";
import { canManageEvent } from "../middleware/auth.js";
import { sendRegistrationConfirmation } from "../services/emailService.js";

export const getEvents = async (req, res, next) => {
  try {
    const { category, status, search } = req.query;
    const filter = {};

    if (category && category !== "all") {
      filter.category = category;
    }

    if (status && status !== "all") {
      filter.status = status;
    }

    if (search && search.trim()) {
      const safeSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { title: { $regex: safeSearch, $options: "i" } },
        { clubName: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const events = await Event.find(filter).sort({ date: 1 });
    res.status(200).json({ success: true, count: events.length, data: events });
  } catch (error) {
    next(error);
  }
};

export const getEventById = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      res.status(404);
      throw new Error("Event not found");
    }

    res.status(200).json({ success: true, data: event });
  } catch (error) {
    next(error);
  }
};

export const createEvent = async (req, res, next) => {
  try {
    const { title, clubName, category, description, date, venue, maxSeats } = req.body;

    if (!title || !clubName || !category || !description || !date || !venue || !maxSeats) {
      res.status(400);
      throw new Error("All fields are required");
    }

    const eventDate = new Date(date);
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    if (Number.isNaN(eventDate.getTime()) || eventDate < today) {
      res.status(400);
      throw new Error("Event date must be today or a future date");
    }

    const event = await Event.create({
      title,
      clubName,
      category,
      description,
      date: eventDate,
      venue,
      maxSeats: Number(maxSeats),
      createdBy: req.user ? req.user._id : null,
    });

    res.status(201).json({ success: true, data: event });
  } catch (error) {
    next(error);
  }
};

export const updateEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      res.status(404);
      throw new Error("Event not found");
    }

    if (!canManageEvent(event, req.user)) {
      res.status(403);
      throw new Error("You can only edit events that you created");
    }

    const { title, clubName, category, description, date, venue, maxSeats, status } = req.body;
    const validStatuses = ["open", "full", "completed"];

    let nextMaxSeats = event.maxSeats;
    if (maxSeats !== undefined) {
      const parsedSeats = Number(maxSeats);
      if (!Number.isInteger(parsedSeats) || parsedSeats < 1) {
        res.status(400);
        throw new Error("Max seats must be a whole number of at least 1");
      }
      if (parsedSeats < event.registeredCount) {
        res.status(400);
        throw new Error(
          `Max seats cannot be less than current registrations (${event.registeredCount})`
        );
      }
      nextMaxSeats = parsedSeats;
    }

    const isStatusChange = status !== undefined && status !== event.status;
    let nextStatus = event.status;

    if (isStatusChange) {
      if (!validStatuses.includes(status)) {
        res.status(400);
        throw new Error("Status must be open, full, or completed");
      }
      if (status === "open" && event.registeredCount >= nextMaxSeats) {
        res.status(400);
        throw new Error("Increase max seats before reopening a full event");
      }
      if (status === "full" && event.registeredCount < nextMaxSeats) {
        res.status(400);
        throw new Error("Status updates to full automatically when all seats are filled");
      }
      nextStatus = status;
    } else if (event.status !== "completed") {
      nextStatus = event.registeredCount >= nextMaxSeats ? "full" : "open";
    }

    if (date !== undefined) {
      const eventDate = new Date(date);
      if (Number.isNaN(eventDate.getTime())) {
        res.status(400);
        throw new Error("Event date must be a valid date");
      }

      const existingDateKey = event.date.toISOString().slice(0, 10);
      const nextDateKey = eventDate.toISOString().slice(0, 10);
      if (nextDateKey !== existingDateKey && nextStatus !== "completed") {
        const today = new Date();
        today.setUTCHours(0, 0, 0, 0);
        if (eventDate < today) {
          res.status(400);
          throw new Error("Event date cannot be in the past");
        }
      }
      event.date = eventDate;
    }

    if (title !== undefined) event.title = title;
    if (clubName !== undefined) event.clubName = clubName;
    if (category !== undefined) event.category = category;
    if (description !== undefined) event.description = description;
    if (venue !== undefined) event.venue = venue;
    event.maxSeats = nextMaxSeats;
    event.status = nextStatus;

    const updatedEvent = await event.save();
    res.status(200).json({ success: true, data: updatedEvent });
  } catch (error) {
    next(error);
  }
};

export const deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      res.status(404);
      throw new Error("Event not found");
    }

    if (!canManageEvent(event, req.user)) {
      res.status(403);
      throw new Error("You can only delete events that you created");
    }

    await Event.findByIdAndDelete(req.params.id);
    await Registration.deleteMany({ eventId: event._id });
    res.status(200).json({ success: true, message: "Event deleted successfully" });
  } catch (error) {
    next(error);
  }
};

export const registerForEvent = async (req, res, next) => {
  try {
    const { studentName, email, department } = req.body;

    if (!studentName || !email || !department) {
      res.status(400);
      throw new Error("Name, email, and department are required");
    }

    const event = await Event.findById(req.params.id);
    if (!event) {
      res.status(404);
      throw new Error("Event not found");
    }

    if (event.status === "completed") {
      res.status(400);
      throw new Error("Registration is closed for completed events");
    }

    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: event._id,
        $expr: { $lt: ["$registeredCount", "$maxSeats"] },
      },
      { $inc: { registeredCount: 1 } },
      { new: true }
    );

    if (!updatedEvent) {
      res.status(400);
      throw new Error("Event is already full");
    }

    try {
      const registration = await Registration.create({
        eventId: event._id,
        studentName,
        email,
        department,
      });

      if (updatedEvent.registeredCount >= updatedEvent.maxSeats) {
        updatedEvent.status = "full";
        await updatedEvent.save();
      }

      const emailResult = await sendRegistrationConfirmation({
        registration,
        event: updatedEvent,
      });

      res.status(201).json({
        success: true,
        data: {
          registration,
          event: updatedEvent,
          emailNotification: emailResult,
        },
      });
    } catch (regError) {
      await Event.findByIdAndUpdate(event._id, {
        $inc: { registeredCount: -1 },
        $set: { status: "open" },
      });
      throw regError;
    }
  } catch (error) {
    next(error);
  }
};

export const getEventRegistrations = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      res.status(404);
      throw new Error("Event not found");
    }

    if (!canManageEvent(event, req.user)) {
      res.status(403);
      throw new Error("You can only view attendees for events that you created");
    }

    const registrations = await Registration.find({ eventId: event._id }).sort({
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      count: registrations.length,
      data: registrations,
    });
  } catch (error) {
    next(error);
  }
};

export const cancelRegistration = async (req, res, next) => {
  try {
    const { id: eventId, registrationId } = req.params;

    const event = await Event.findById(eventId);
    if (!event) {
      res.status(404);
      throw new Error("Event not found");
    }

    const registration = await Registration.findById(registrationId);
    if (!registration || registration.eventId.toString() !== event._id.toString()) {
      res.status(404);
      throw new Error("Registration not found");
    }

    const isOwnerOrAdmin = canManageEvent(event, req.user);
    const isSelf =
      req.user.email &&
      registration.email.toLowerCase() === req.user.email.toLowerCase();

    if (!isOwnerOrAdmin && !isSelf) {
      res.status(403);
      throw new Error("You do not have permission to cancel this registration");
    }

    if (!isOwnerOrAdmin && event.status === "completed") {
      res.status(400);
      throw new Error("Cannot cancel registration for a completed event");
    }

    const deleted = await Registration.findOneAndDelete({
      _id: registration._id,
      eventId: event._id,
    });
    if (!deleted) {
      res.status(404);
      throw new Error("Registration not found");
    }

    let updatedEvent = await Event.findOneAndUpdate(
      { _id: event._id, registeredCount: { $gt: 0 } },
      { $inc: { registeredCount: -1 } },
      { new: true }
    );

    if (
      updatedEvent &&
      updatedEvent.status === "full" &&
      updatedEvent.registeredCount < updatedEvent.maxSeats
    ) {
      updatedEvent.status = "open";
      updatedEvent = await updatedEvent.save();
    }

    res.status(200).json({
      success: true,
      message: "Registration cancelled",
      data: {
        registrationId: deleted._id,
        event: updatedEvent || event,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getMyRegistrations = async (req, res, next) => {
  try {
    const email = req.user.email.toLowerCase();
    const registrations = await Registration.find({ email })
      .populate(
        "eventId",
        "title clubName category date venue status maxSeats registeredCount"
      )
      .sort({ createdAt: -1 });

    const valid = registrations.filter((reg) => Boolean(reg.eventId));

    res.status(200).json({
      success: true,
      count: valid.length,
      data: valid,
    });
  } catch (error) {
    next(error);
  }
};