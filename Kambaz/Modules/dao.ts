import { v4 as uuidv4 } from "uuid";
import type database from "../Database";

type Module = (typeof database.modules)[number];
type ModuleFields = Omit<Module, "_id" | "course">;

export default function ModulesDao(db: typeof database) {
  const findModulesForCourse = (courseId: string) =>
    db.modules.filter((module) => module.course === courseId);

  const createModule = (courseId: string, fields: Partial<ModuleFields> & Pick<Module, "name">) => {
    const module = { description: "", lessons: [], ...fields, _id: uuidv4(), course: courseId };
    db.modules.push(module);
    return module;
  };

  const deleteModule = (moduleId: string) => {
    const count = db.modules.length;
    db.modules = db.modules.filter((module) => module._id !== moduleId);
    return db.modules.length !== count;
  };

  const updateModule = (moduleId: string, fields: Partial<ModuleFields>) => {
    const index = db.modules.findIndex((module) => module._id === moduleId);
    if (index === -1) return;
    const current = db.modules[index];
    const module = { ...current, ...fields, _id: current._id, course: current.course };
    db.modules[index] = module;
    return module;
  };

  return { findModulesForCourse, createModule, deleteModule, updateModule };
}
