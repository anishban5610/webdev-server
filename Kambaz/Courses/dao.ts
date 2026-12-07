import { randomUUID } from "node:crypto";
import type { InferSchemaType } from "mongoose";
import model from "./model";
import type schema from "./schema";
import enrollments from "../Enrollments/model";
import modules from "../Modules/model";
import assignments from "../Assignments/model";
import { Quiz, QuizAttempt } from "../Quizzes/model";

type CourseFields = Omit<InferSchemaType<typeof schema>, "_id">;

export default function CoursesDao() {
  const findAllCourses = () => model.find();
  const findOwnedCourses = (creator: string) => model.find({ creator });
  const courseExists = (id: string) => model.exists({ _id: id });
  const createCourse = (fields: Partial<CourseFields> & Pick<CourseFields, "name">) =>
    model.create({ ...fields, _id: randomUUID() });
  const updateCourse = (id: string, fields: Partial<CourseFields>) => {
    const { _id, creator, ...updates } = fields as Partial<InferSchemaType<typeof schema>>;
    return model.findByIdAndUpdate(id, { $set: updates }, {
      returnDocument: "after",
      runValidators: true,
    });
  };
  const deleteCourse = async (id: string) => {
    const result = await model.deleteOne({ _id: id });
    await Promise.all([
      enrollments.deleteMany({ course: id }),
      modules.deleteMany({ course: id }),
      assignments.deleteMany({ course: id }),
      Quiz.deleteMany({ course: id }),
      QuizAttempt.deleteMany({ course: id }),
    ]);
    return result.deletedCount > 0;
  };

  return { findAllCourses, findOwnedCourses, courseExists, createCourse, deleteCourse, updateCourse };
}
