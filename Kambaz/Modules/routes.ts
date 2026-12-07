import type { Express } from "express";
import CoursesDao from "../Courses/dao";
import { canEditCourse } from "../Courses/access";
import model from "./model";
import ModulesDao from "./dao";

export default function ModuleRoutes(app: Express) {
  const dao = ModulesDao();
  const { courseExists } = CoursesDao();

  app.get("/api/courses/:courseId/modules", async (req, res) => {
    res.json(await dao.findModulesForCourse(req.params.courseId));
  });

  app.post("/api/courses/:courseId/modules", async (req, res) => {
    const { courseId } = req.params;
    if (!(await courseExists(courseId))) return res.sendStatus(404);
    if (!await canEditCourse(req, courseId)) return res.sendStatus(403);
    const { name, description = "", lessons = [] } = req.body ?? {};
    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ message: "Module name is required" });
    }
    res.status(201).json(await dao.createModule(courseId, { name: name.trim(), description, lessons }));
  });

  app.delete("/api/modules/:moduleId", async (req, res) => {
    const current = await model.findById(req.params.moduleId).select("course");
    if (!current) return res.sendStatus(404);
    if (!await canEditCourse(req, current.course)) return res.sendStatus(403);
    res.sendStatus(await dao.deleteModule(req.params.moduleId) ? 200 : 404);
  });

  app.put("/api/modules/:moduleId", async (req, res) => {
    const current = await model.findById(req.params.moduleId).select("course");
    if (!current) return res.sendStatus(404);
    if (!await canEditCourse(req, current.course)) return res.sendStatus(403);
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ message: "Expected a module object" });
    }
    const { name, description, lessons } = req.body;
    if (name !== undefined && (typeof name !== "string" || !name.trim())) {
      return res.status(400).json({ message: "Module name is required" });
    }
    const module = await dao.updateModule(req.params.moduleId, {
      ...(name === undefined ? {} : { name: name.trim() }),
      ...(description === undefined ? {} : { description }),
      ...(lessons === undefined ? {} : { lessons }),
    });
    if (!module) return res.sendStatus(404);
    res.json(module);
  });
}
