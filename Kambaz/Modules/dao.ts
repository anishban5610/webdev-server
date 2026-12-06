import { randomUUID } from "node:crypto";
import type { InferSchemaType } from "mongoose";
import model from "./model";
import type schema from "./schema";

type ModuleFields = Omit<InferSchemaType<typeof schema>, "_id" | "course">;

export default function ModulesDao() {
  const findModulesForCourse = (courseId: string) => model.find({ course: courseId });
  const createModule = (courseId: string, fields: Partial<ModuleFields> & Pick<ModuleFields, "name">) =>
    model.create({ ...fields, _id: randomUUID(), course: courseId });
  const updateModule = (id: string, fields: Partial<ModuleFields>) => {
    const { _id, course, ...updates } = fields as Partial<InferSchemaType<typeof schema>>;
    return model.findByIdAndUpdate(id, { $set: updates }, {
      returnDocument: "after",
      runValidators: true,
    });
  };
  const deleteModule = async (id: string) =>
    (await model.deleteOne({ _id: id })).deletedCount > 0;

  return { findModulesForCourse, createModule, updateModule, deleteModule };
}
