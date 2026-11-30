import { v4 as uuidv4 } from "uuid";
import type database from "../Database";

type Assignment = (typeof database.assignments)[number];

export default function AssignmentsDao(db: typeof database) {
  const findAssignmentsForCourse = (courseId: string) =>
    db.assignments.filter((assignment) => assignment.course === courseId);
  const createAssignment = (courseId: string, fields: Omit<Assignment, "_id" | "course">) => {
    const assignment = { ...fields, _id: uuidv4(), course: courseId };
    db.assignments.push(assignment);
    return assignment;
  };
  const updateAssignment = (id: string, fields: Partial<Assignment>) => {
    const index = db.assignments.findIndex((assignment) => assignment._id === id);
    if (index === -1) return;
    const existing = db.assignments[index];
    const assignment = { ...existing, ...fields, _id: id, course: existing.course };
    db.assignments[index] = assignment;
    return assignment;
  };
  const deleteAssignment = (id: string) => {
    const index = db.assignments.findIndex((assignment) => assignment._id === id);
    if (index === -1) return false;
    db.assignments.splice(index, 1);
    return true;
  };
  return { findAssignmentsForCourse, createAssignment, updateAssignment, deleteAssignment };
}
