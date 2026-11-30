import { v4 as uuidv4 } from "uuid";
import type database from "../Database";

export default function EnrollmentsDao(db: typeof database) {
  const enrollUserInCourse = (userId: string, courseId: string) => {
    if (!db.enrollments.some(({ user, course }) => user === userId && course === courseId)) {
      db.enrollments.push({ _id: uuidv4(), user: userId, course: courseId });
    }
  };
  const unenrollUserFromCourse = (userId: string, courseId: string) => {
    db.enrollments = db.enrollments.filter(({ user, course }) => user !== userId || course !== courseId);
  };
  return { enrollUserInCourse, unenrollUserFromCourse };
}
