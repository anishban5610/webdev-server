import { Schema } from "mongoose";

const schema = new Schema({
  _id: String,
  title: { type: String, required: true, trim: true },
  description: { type: String, default: "" },
  points: { type: Number, default: 0 },
  due: String,
  available: String,
  until: String,
  group: String,
  displayGradeAs: String,
  submissionType: String,
  entryOptions: { type: [String], default: undefined },
  assignTo: String,
  notes: String,
  course: { type: String, ref: "CourseModel", required: true, immutable: true, index: true },
}, { collection: "assignments", versionKey: false });

export default schema;
