import jwt from "jsonwebtoken";
import User from "../models/User.js";

let warnedMissingSecret = false;

export const getJwtSecret = () => {
  if (process.env.JWT_SECRET) {
    return process.env.JWT_SECRET;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET environment variable must be set in production");
  }

  if (!warnedMissingSecret && process.env.NODE_ENV !== "test") {
    warnedMissingSecret = true;
    console.warn(
      "Warning: JWT_SECRET is not set. Using a temporary development secret; set JWT_SECRET in .env."
    );
  }

  return "clubhub-dev-secret-change-in-env";
};

export const signToken = (user) =>
  jwt.sign(
    { sub: user._id.toString(), role: user.role },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );

export const canManageEvent = (event, user) => {
  if (!user) return false;
  if (user.role === "admin") return true;
  if (user.role !== "organizer") return false;
  if (!event?.createdBy) return false;

  const ownerId =
    typeof event.createdBy === "object" && event.createdBy !== null && event.createdBy._id
      ? event.createdBy._id.toString()
      : event.createdBy.toString();

  return ownerId === user._id.toString();
};

export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
      res.status(401);
      throw new Error("Authentication required");
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      res.status(401);
      throw new Error("Authentication required");
    }

    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findById(decoded.sub);
    if (!user) {
      res.status(401);
      throw new Error("User account no longer exists");
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      res.status(401);
    } else if (res.statusCode === 200) {
      res.status(401);
    }
    next(error);
  }
};

export const authorize =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) {
      res.status(401);
      return next(new Error("Authentication required"));
    }

    if (!roles.includes(req.user.role)) {
      res.status(403);
      return next(new Error("You do not have permission to perform this action"));
    }

    return next();
  };
