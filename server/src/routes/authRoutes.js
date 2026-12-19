import express from "express";
import {
  register,
  login,
  getMe,
  upgradeToOrganizer,
} from "../controllers/authController.js";
import { getMyRegistrations } from "../controllers/eventController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", protect, getMe);
router.post("/upgrade", protect, upgradeToOrganizer);
router.get("/my-registrations", protect, getMyRegistrations);

export default router;
