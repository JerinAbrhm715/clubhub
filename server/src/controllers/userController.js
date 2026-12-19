import User from "../models/User.js";

const ALLOWED_TARGET_ROLES = ["student", "organizer"];
const VALID_FILTER_ROLES = ["student", "organizer", "admin"];

export const listUsers = async (req, res, next) => {
  try {
    const { search, role } = req.query;
    const filter = {};

    if (role && role !== "all") {
      if (!VALID_FILTER_ROLES.includes(role)) {
        res.status(400);
        throw new Error("Role filter must be student, organizer, or admin");
      }
      filter.role = role;
    }

    if (search && search.trim()) {
      const safeSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { name: { $regex: safeSearch, $options: "i" } },
        { email: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const users = await User.find(filter).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: users.length,
      data: users.map((user) => user.toPublicJSON()),
    });
  } catch (error) {
    next(error);
  }
};

export const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;

    if (!ALLOWED_TARGET_ROLES.includes(role)) {
      res.status(400);
      throw new Error("Role must be student or organizer");
    }

    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      res.status(404);
      throw new Error("User not found");
    }

    if (targetUser._id.toString() === req.user._id.toString()) {
      res.status(400);
      throw new Error("You cannot change your own role");
    }

    if (targetUser.role === "admin") {
      res.status(400);
      throw new Error("Admin account roles cannot be changed here");
    }

    targetUser.role = role;
    await targetUser.save();

    res.status(200).json({
      success: true,
      data: targetUser.toPublicJSON(),
    });
  } catch (error) {
    next(error);
  }
};
