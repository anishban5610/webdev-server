import { randomUUID } from "node:crypto";
import type { InferSchemaType } from "mongoose";
import model from "./model";
import type schema from "./schema";
import enrollments from "../Enrollments/model";

type User = InferSchemaType<typeof schema>;
type NewUser = Partial<Omit<User, "_id">> & Pick<User, "username" | "password">;

export default function UsersDao() {
  const findAllUsers = ({ role, name }: { role?: User["role"]; name?: string } = {}) => {
    const text = name?.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = text ? new RegExp(text, "i") : undefined;
    return model.find({
      ...(role ? { role } : {}),
      ...(pattern ? { $or: [{ firstName: pattern }, { lastName: pattern }] } : {}),
    });
  };
  const findUserById = (id: string) => model.findById(id);
  const findUserByUsername = (username: string) => model.findOne({ username });
  const findUserByCredentials = (username: string, password: string) => model.findOne({ username, password });
  const userFilter = (id: string, demoOnly: boolean) =>
    demoOnly ? { _id: id, demoAccount: true, role: "USER" as const } : { _id: id };
  const updateUser = (id: string, fields: Partial<Omit<User, "_id">>, demoOnly = false) =>
    model.findOneAndUpdate(userFilter(id, demoOnly), { $set: fields }, { returnDocument: "after", runValidators: true });
  const deleteUser = async (id: string, demoOnly = false) => {
    const user = await model.findOneAndDelete(userFilter(id, demoOnly));
    if (user) await enrollments.deleteMany({ user: id });
    return user;
  };
  const createUser = (fields: NewUser) => model.create({ ...fields, _id: randomUUID() });

  return { createUser, findAllUsers, findUserById, findUserByUsername, findUserByCredentials, updateUser, deleteUser };
}
