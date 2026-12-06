import { Schema } from "mongoose";

const schema = new Schema({
  _id: String,
  user: { type: String, ref: "UserModel", required: true },
  course: { type: String, ref: "CourseModel", required: true, index: true },
}, { collection: "enrollments", versionKey: false });

schema.index({ user: 1, course: 1 }, { unique: true });

export default schema;
