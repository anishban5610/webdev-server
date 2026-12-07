import type { Express, Request, Response } from "express";
import CoursesDao from "./dao";
import EnrollmentsDao from "../Enrollments/dao";
import UsersDao from "../Users/dao";
import { canEditCourse, signedInUser } from "./access";

export default function CourseRoutes(app: Express) {
  const dao = CoursesDao();
  const enrollmentsDao = EnrollmentsDao();
  const usersDao = UsersDao();

  const findCoursesForEnrolledUser = async (req: Request<{ userId: string }>, res: Response) => {
    const userId = req.params.userId === "current" ? req.session.userId : req.params.userId;
    if (!userId) return res.sendStatus(401);
    const user = await usersDao.findUserById(userId);
    res.json(user?.role === "FACULTY" ? await dao.findOwnedCourses(userId) : await enrollmentsDao.findCoursesForUser(userId));
  };

  const createCourse = async (req: Request, res: Response, userId?: string) => {
    if (typeof req.body?.name !== "string" || !req.body.name.trim()) {
      return res.status(400).json({ message: "Course name is required" });
    }
    const user = await signedInUser(req);
    if (user?.role !== "FACULTY") return res.sendStatus(403);
    const course = await dao.createCourse({ ...req.body, creator: user._id });
    try {
      if (userId) await enrollmentsDao.enrollUserInCourse(userId, course._id);
    } catch (error) {
      await dao.deleteCourse(course._id);
      throw error;
    }
    res.status(201).json(course);
  };

  const deleteCourse = async (req: Request<{ courseId: string }>, res: Response) => {
    if (!await canEditCourse(req, req.params.courseId)) return res.sendStatus(403);
    res.sendStatus(await dao.deleteCourse(req.params.courseId) ? 200 : 404);
  };

  const updateCourse = async (req: Request<{ courseId: string }>, res: Response) => {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ message: "Expected a course object" });
    }
    if (!await canEditCourse(req, req.params.courseId)) return res.sendStatus(403);
    const course = await dao.updateCourse(req.params.courseId, req.body);
    if (!course) return res.sendStatus(404);
    res.json(course);
  };

  app.get("/api/courses/:courseId/users", async (req, res) => {
    res.json(await enrollmentsDao.findUsersForCourse(req.params.courseId));
  });
  app.get("/api/courses", async (_req, res) => res.json(await dao.findAllCourses()));
  app.get("/api/users/:userId/courses", findCoursesForEnrolledUser);
  app.post("/api/courses", (req, res) => createCourse(req, res));
  app.post("/api/users/current/courses", (req, res) => {
    const userId = req.session.userId;
    if (!userId) return res.sendStatus(401);
    return createCourse(req, res, userId);
  });
  app.delete("/api/courses/:courseId", deleteCourse);
  app.put("/api/courses/:courseId", updateCourse);

  const enrollmentPath = "/api/users/:userId/courses/:courseId";
  const changeEnrollment = (change: (userId: string, courseId: string) => Promise<unknown>) =>
    async (req: Request<{ userId: string; courseId: string }>, res: Response) => {
      const { userId, courseId } = req.params;
      const current = req.session.userId;
      const target = userId === "current" ? current : userId;
      if (!target) return res.sendStatus(401);
      if (target !== current) {
        const user = await usersDao.findUserById(target);
        if (!user) return res.sendStatus(404);
        if (!user.demoAccount || user.role !== "USER") return res.sendStatus(403);
      }
      if (target === current && (await signedInUser(req))?.role === "FACULTY") return res.sendStatus(403);
      if (!(await dao.courseExists(courseId))) return res.sendStatus(404);
      await change(target, courseId);
      if (target === current) return res.sendStatus(204);
      res.json({ user: target, course: courseId });
    };
  app.post(enrollmentPath, changeEnrollment(enrollmentsDao.enrollUserInCourse));
  app.delete(enrollmentPath, changeEnrollment(enrollmentsDao.unenrollUserFromCourse));
}
