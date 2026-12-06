import "dotenv/config";
import mongoose from "mongoose";
import seeds from "./index";
import users from "../Users/model";
import courses from "../Courses/model";
import modules from "../Modules/model";
import enrollments from "../Enrollments/model";
import assignments from "../Assignments/model";

const connectionString = process.env.DATABASE_CONNECTION_STRING || "mongodb://127.0.0.1:27017/kambaz";
await mongoose.connect(connectionString, { serverSelectionTimeoutMS: 5000 });

try {
  for (const [collection, documents] of [
    [users.collection, seeds.users],
    [courses.collection, seeds.courses],
    [modules.collection, seeds.modules],
    [assignments.collection, seeds.assignments],
    [enrollments.collection, seeds.enrollments],
  ] as const) {
    await collection.bulkWrite(documents.map(({ _id, ...fields }) => ({
      updateOne: { filter: { _id }, update: { $setOnInsert: fields }, upsert: true },
    })));
    console.log(`${collection.name}: ${await collection.countDocuments()} documents`);
  }
} finally {
  await mongoose.disconnect();
}
