import { randomUUID } from "node:crypto";
import type { InferSchemaType } from "mongoose";
import model from "./model";
import type schema from "./schema";

type AssignmentFields = Omit<InferSchemaType<typeof schema>, "_id" | "course">;

export default function AssignmentsDao() {
  const findAssignmentsForCourse = (courseId: string) => model.find({ course: courseId });
  const createAssignment = (courseId: string, fields: Partial<AssignmentFields> & Pick<AssignmentFields, "title">) =>
    model.create({ ...fields, _id: randomUUID(), course: courseId });
  const updateAssignment = (id: string, fields: Partial<AssignmentFields>) => {
    const { _id, course, ...updates } = fields as Partial<InferSchemaType<typeof schema>>;
    return model.findByIdAndUpdate(id, { $set: updates }, {
      returnDocument: "after",
      runValidators: true,
    });
  };
  const deleteAssignment = async (id: string) =>
    (await model.deleteOne({ _id: id })).deletedCount > 0;

  return { findAssignmentsForCourse, createAssignment, updateAssignment, deleteAssignment };
}
