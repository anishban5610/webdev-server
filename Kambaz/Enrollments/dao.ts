import { randomUUID } from "node:crypto";
import type { HydratedDocument, InferSchemaType } from "mongoose";
import type courseSchema from "../Courses/schema";
import type userSchema from "../Users/schema";
import model from "./model";

type Course = HydratedDocument<InferSchemaType<typeof courseSchema>>;
type User = HydratedDocument<InferSchemaType<typeof userSchema>>;

export default function EnrollmentsDao() {
  const findCoursesForUser = async (user: string) => {
    const enrollments = await model.find({ user }).populate<{ course: Course | null }>("course");
    return enrollments.flatMap(({ course }) => course ? [course] : []);
  };
  const findUsersForCourse = async (course: string) => {
    const enrollments = await model.find({ course }).populate<{ user: User | null }>("user");
    return enrollments.flatMap(({ user }) => user ? [user] : []);
  };
  const enrollUserInCourse = async (user: string, course: string) => {
    try {
      await model.updateOne({ user, course }, { $setOnInsert: { _id: randomUUID() } }, { upsert: true });
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === 11000)) throw error;
      if (!(await model.exists({ user, course }))) throw error;
    }
  };
  const unenrollUserFromCourse = (user: string, course: string) => model.deleteMany({ user, course });

  return { findCoursesForUser, findUsersForCourse, enrollUserInCourse, unenrollUserFromCourse };
}
