import mongoose from "mongoose";

export default new mongoose.Schema(
  {
    _id: String,
    title: { type: String, required: true, trim: true },
    completed: { type: Boolean, default: false },
  },
  { collection: "todos" }
);
