import type { Request } from "express";
import users from "../Users/model";
import courses from "./model";
import enrollments from "../Enrollments/model";

export function signedInUser(req: Request) {
  return req.session.userId ? users.findById(req.session.userId) : null;
}

export async function canEditCourse(req: Request, courseId: string) {
  const user = await signedInUser(req);
  return user?.role === "FACULTY" && Boolean(await courses.exists({ _id: courseId, creator: user._id }));
}

export async function courseAccess(req: Request, courseId: string) {
  const user = await signedInUser(req);
  if (!user) return null;
  const course = await courses.findById(courseId);
  if (!course) return null;
  if (user.role === "FACULTY" && course.creator === user._id) return { userId: user._id, faculty: true };
  if (user.role !== "FACULTY" && await enrollments.exists({ course: courseId, user: user._id })) {
    return { userId: user._id, faculty: false };
  }
  return null;
}
