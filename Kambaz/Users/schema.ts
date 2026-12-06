import mongoose from "mongoose";
export const userRoles = ["STUDENT", "FACULTY", "ADMIN", "USER", "TA"] as const;

const userSchema = new mongoose.Schema({
  _id: String,
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true, select: false },
  // The public course exercises can manage self-registered demo records.
  demoAccount: { type: Boolean, default: false },
  firstName: String,
  email: String,
  lastName: String,
  dob: Date,
  role: {
    type: String,
    enum: userRoles,
    default: "USER",
  },
  loginId: String,
  section: String,
  lastActivity: Date,
  totalActivity: String,
},
{ collection: "users" });
export default userSchema;
