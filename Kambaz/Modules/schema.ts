import { Schema } from "mongoose";

const schema = new Schema({
  _id: String,
  name: { type: String, required: true, trim: true },
  description: { type: String, default: "" },
  course: { type: String, ref: "CourseModel", required: true, immutable: true, index: true },
  lessons: [{
    _id: String,
    name: String,
    description: String,
    module: String,
  }],
}, { collection: "modules", versionKey: false });

export default schema;
