import type { Express } from "express";
import ModulesDao from "./dao";

export default function ModuleRoutes(app: Express, db: Parameters<typeof ModulesDao>[0]) {
  const dao = ModulesDao(db);

  app.get("/api/courses/:courseId/modules", (req, res) => {
    res.json(dao.findModulesForCourse(req.params.courseId));
  });

  app.post("/api/courses/:courseId/modules", (req, res) => {
    const { courseId } = req.params;
    if (!db.courses.some((course) => course._id === courseId)) return res.sendStatus(404);
    const { name, description = "", lessons = [] } = req.body ?? {};
    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ message: "Module name is required" });
    }
    res.status(201).json(dao.createModule(courseId, { name: name.trim(), description, lessons }));
  });

  app.delete("/api/modules/:moduleId", (req, res) => {
    res.sendStatus(dao.deleteModule(req.params.moduleId) ? 200 : 404);
  });

  app.put("/api/modules/:moduleId", (req, res) => {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ message: "Expected a module object" });
    }
    const { name, description, lessons } = req.body;
    if (name !== undefined && (typeof name !== "string" || !name.trim())) {
      return res.status(400).json({ message: "Module name is required" });
    }
    const module = dao.updateModule(req.params.moduleId, {
      ...(name === undefined ? {} : { name: name.trim() }),
      ...(description === undefined ? {} : { description }),
      ...(lessons === undefined ? {} : { lessons }),
    });
    if (!module) return res.sendStatus(404);
    res.json(module);
  });
}
