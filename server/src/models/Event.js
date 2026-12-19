import mongoose from "mongoose";

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Event title is required"],
      trim: true,
      maxlength: [100, "Title cannot exceed 100 characters"],
    },
    clubName: {
      type: String,
      required: [true, "Club name is required"],
      trim: true,
      maxlength: [60, "Club name cannot exceed 60 characters"],
    },
    category: {
      type: String,
      enum: ["tech", "cultural", "literary", "sports", "other"],
      required: [true, "Category is required"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [600, "Description cannot exceed 600 characters"],
    },
    date: {
      type: Date,
      required: [true, "Event date is required"],
    },
    venue: {
      type: String,
      required: [true, "Venue is required"],
      trim: true,
      maxlength: [100, "Venue cannot exceed 100 characters"],
    },
    maxSeats: {
      type: Number,
      required: [true, "Max seats is required"],
      min: [1, "Max seats must be at least 1"],
    },
    registeredCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: ["open", "full", "completed"],
      default: "open",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Event", eventSchema);