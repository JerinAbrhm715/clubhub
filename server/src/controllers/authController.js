import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { signToken } from "../middleware/auth.js";

const isValidInviteCode = (providedCode) => {
  const configuredCode = process.env.ORGANIZER_INVITE_CODE;
  if (!configuredCode || !providedCode || typeof providedCode !== "string") {
    return false;
  }

  const provided = Buffer.from(providedCode.trim());
  const configured = Buffer.from(configuredCode.trim());
  if (provided.length !== configured.length) {
    return false;
  }

  return crypto.timingSafeEqual(provided, configured);
};

export const register = async (req, res, next) => {
  try {
    const { name, email, password, department, inviteCode } = req.body;

    if (!name || !email || !password) {
      res.status(400);
      throw new Error("Name, email, and password are required");
    }

    if (typeof password !== "string" || password.length < 8) {
      res.status(400);
      throw new Error("Password must be at least 8 characters");
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      res.status(409);
      throw new Error("An account with this email already exists");
    }

    let role = "student";
    if (inviteCode && String(inviteCode).trim()) {
      if (!isValidInviteCode(String(inviteCode))) {
        res.status(403);
        throw new Error("Invalid organizer invite code");
      }
      role = "organizer";
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash,
      role,
      department: department ? String(department).trim() : "",
    });

    const token = signToken(user);
    res.status(201).json({
      success: true,
      data: { token, user: user.toPublicJSON() },
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400);
      throw new Error("Email and password are required");
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select("+passwordHash");
    if (!user) {
      res.status(401);
      throw new Error("Invalid email or password");
    }

    const matches = await bcrypt.compare(String(password), user.passwordHash);
    if (!matches) {
      res.status(401);
      throw new Error("Invalid email or password");
    }

    const token = signToken(user);
    res.status(200).json({
      success: true,
      data: { token, user: user.toPublicJSON() },
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = (req, res) => {
  res.status(200).json({
    success: true,
    data: req.user.toPublicJSON(),
  });
};

export const upgradeToOrganizer = async (req, res, next) => {
  try {
    const { inviteCode } = req.body;

    if (req.user.role === "organizer" || req.user.role === "admin") {
      res.status(400);
      throw new Error("Account already has organizer privileges");
    }

    if (!inviteCode || !String(inviteCode).trim()) {
      res.status(400);
      throw new Error("Organizer invite code is required");
    }

    if (!isValidInviteCode(String(inviteCode))) {
      res.status(403);
      throw new Error("Invalid organizer invite code");
    }

    req.user.role = "organizer";
    await req.user.save();

    const token = signToken(req.user);
    res.status(200).json({
      success: true,
      data: { token, user: req.user.toPublicJSON() },
    });
  } catch (error) {
    next(error);
  }
};
