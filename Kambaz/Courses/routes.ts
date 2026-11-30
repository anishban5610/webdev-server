import type { Express, Request, Response } from "express";
import CoursesDao from "./dao";
import EnrollmentsDao from "../Enrollments/dao";

export default function CourseRoutes(app: Express, db: Parameters<typeof CoursesDao>[0]) {
  const dao = CoursesDao(db);
  const enrollmentsDao = EnrollmentsDao(db);

  const findCoursesForEnrolledUser = (req: Request<{ userId: string }>, res: Response) => {
    const userId = req.params.userId === "current" ? req.session.userId : req.params.userId;
    if (!userId) return res.sendStatus(401);
    res.json(dao.findCoursesForEnrolledUser(userId));
  };

  const createCourse = (req: Request, res: Response) => {
    const userId = req.session.userId;
    if (!userId) return res.sendStatus(401);
    if (typeof req.body?.name !== "string" || !req.body.name.trim()) {
      return res.status(400).json({ message: "Course name is required" });
    }
    const course = dao.createCourse(req.body);
    enrollmentsDao.enrollUserInCourse(userId, course._id);
    res.status(201).json(course);
  };

  const deleteCourse = (req: Request<{ courseId: string }>, res: Response) => {
    res.sendStatus(dao.deleteCourse(req.params.courseId) ? 200 : 404);
  };

  const updateCourse = (req: Request<{ courseId: string }>, res: Response) => {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ message: "Expected a course object" });
    }
    const course = dao.updateCourse(req.params.courseId, req.body);
    if (!course) return res.sendStatus(404);
    res.json(course);
  };

  app.get("/api/courses", (_req, res) => res.json(dao.findAllCourses()));
  app.get("/api/users/:userId/courses", findCoursesForEnrolledUser);
  app.post("/api/users/current/courses", createCourse);
  app.delete("/api/courses/:courseId", deleteCourse);
  app.put("/api/courses/:courseId", updateCourse);

  const enrollmentPath = "/api/users/:userId/courses/:courseId";
  const changeEnrollment = (change: (userId: string, courseId: string) => void) =>
    (req: Request<{ userId: string; courseId: string }>, res: Response) => {
      const { userId, courseId } = req.params;
      const current = req.session.userId;
      if (!current) return res.sendStatus(401);
      if (userId !== "current" && userId !== current) return res.sendStatus(403);
      if (!db.courses.some((course) => course._id === courseId)) return res.sendStatus(404);
      change(current, courseId);
      res.sendStatus(204);
    };
  app.post(enrollmentPath, changeEnrollment(enrollmentsDao.enrollUserInCourse));
  app.delete(enrollmentPath, changeEnrollment(enrollmentsDao.unenrollUserFromCourse));
}
