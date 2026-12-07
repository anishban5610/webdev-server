import type { Express } from "express";
import CoursesDao from "../Courses/dao";
import { canEditCourse } from "../Courses/access";
import model from "./model";
import AssignmentsDao from "./dao";

export default function AssignmentRoutes(app: Express) {
  const dao = AssignmentsDao();
  const { courseExists } = CoursesDao();
  app.get("/api/courses/:courseId/assignments", async (req, res) => {
    res.json(await dao.findAssignmentsForCourse(req.params.courseId));
  });
  app.post("/api/courses/:courseId/assignments", async (req, res) => {
    const { courseId } = req.params;
    if (!(await courseExists(courseId))) return res.sendStatus(404);
    if (!await canEditCourse(req, courseId)) return res.sendStatus(403);
    if (typeof req.body?.title !== "string" || !req.body.title.trim()) {
      return res.status(400).json({ message: "Assignment name is required" });
    }
    res.status(201).json(await dao.createAssignment(courseId, req.body));
  });
  app.put("/api/assignments/:assignmentId", async (req, res) => {
    const current = await model.findById(req.params.assignmentId).select("course");
    if (!current) return res.sendStatus(404);
    if (!await canEditCourse(req, current.course)) return res.sendStatus(403);
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) return res.sendStatus(400);
    const assignment = await dao.updateAssignment(req.params.assignmentId, req.body);
    if (!assignment) return res.sendStatus(404);
    res.json(assignment);
  });
  app.delete("/api/assignments/:assignmentId", async (req, res) => {
    const current = await model.findById(req.params.assignmentId).select("course");
    if (!current) return res.sendStatus(404);
    if (!await canEditCourse(req, current.course)) return res.sendStatus(403);
    res.sendStatus(await dao.deleteAssignment(req.params.assignmentId) ? 200 : 404);
  });
}
