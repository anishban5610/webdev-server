import { Schema } from "mongoose";

const schema = new Schema({
  _id: String,
  creator: { type: String, index: true },
  name: { type: String, required: true, trim: true },
  term: { type: String, default: "" },
  number: { type: String, default: "" },
  startDate: { type: String, default: "" },
  endDate: { type: String, default: "" },
  department: { type: String, default: "" },
  credits: { type: Number, default: 0 },
  description: { type: String, default: "" },
  image: { type: String, default: "/images/reactjs.jpg" },
}, { collection: "courses", versionKey: false });

export default schema;
