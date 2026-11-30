import type { Express } from "express";
import AssignmentsDao from "./dao";

export default function AssignmentRoutes(app: Express, db: Parameters<typeof AssignmentsDao>[0]) {
  const dao = AssignmentsDao(db);
  app.get("/api/courses/:courseId/assignments", (req, res) => {
    res.json(dao.findAssignmentsForCourse(req.params.courseId));
  });
  app.post("/api/courses/:courseId/assignments", (req, res) => {
    const { courseId } = req.params;
    if (!db.courses.some((course) => course._id === courseId)) return res.sendStatus(404);
    if (typeof req.body?.title !== "string" || !req.body.title.trim()) {
      return res.status(400).json({ message: "Assignment name is required" });
    }
    res.status(201).json(dao.createAssignment(courseId, req.body));
  });
  app.put("/api/assignments/:assignmentId", (req, res) => {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) return res.sendStatus(400);
    const assignment = dao.updateAssignment(req.params.assignmentId, req.body);
    if (!assignment) return res.sendStatus(404);
    res.json(assignment);
  });
  app.delete("/api/assignments/:assignmentId", (req, res) => {
    res.sendStatus(dao.deleteAssignment(req.params.assignmentId) ? 200 : 404);
  });
}
