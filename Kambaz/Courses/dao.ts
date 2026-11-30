import { v4 as uuidv4 } from "uuid";
import type database from "../Database";

type Course = (typeof database.courses)[number];
type CourseFields = Omit<Course, "_id">;

export default function CoursesDao(db: typeof database) {
  const findAllCourses = () => db.courses;
  const findCoursesForEnrolledUser = (userId: string) =>
    db.courses.filter((course) => db.enrollments.some(
      (enrollment) => enrollment.user === userId && enrollment.course === course._id
    ));

  const createCourse = (fields: Partial<CourseFields> & Pick<Course, "name">) => {
    const course: Course = {
      term: "", number: "", startDate: "", endDate: "", department: "", credits: 0,
      description: "", image: "/images/reactjs.jpg",
      ...fields,
      _id: uuidv4(),
    };
    db.courses.push(course);
    return course;
  };

  const deleteCourse = (id: string) => {
    const count = db.courses.length;
    db.courses = db.courses.filter((course) => course._id !== id);
    db.enrollments = db.enrollments.filter((enrollment) => enrollment.course !== id);
    return db.courses.length !== count;
  };

  const updateCourse = (id: string, updates: Partial<CourseFields>) => {
    const index = db.courses.findIndex((course) => course._id === id);
    if (index === -1) return;
    const course = { ...db.courses[index], ...updates, _id: id };
    db.courses[index] = course;
    return course;
  };

  return { findAllCourses, findCoursesForEnrolledUser, createCourse, deleteCourse, updateCourse };
}
