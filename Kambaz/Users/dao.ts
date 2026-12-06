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
  const updateUser = (id: string, fields: Partial<Omit<User, "_id">>) =>
    model.findByIdAndUpdate(id, { $set: fields }, { returnDocument: "after", runValidators: true });
  const deleteUser = async (id: string) => {
    const user = await model.findByIdAndDelete(id);
    await enrollments.deleteMany({ user: id });
    return user;
  };
  const createUser = (fields: NewUser) => model.create({ ...fields, _id: randomUUID() });

  return { createUser, findAllUsers, findUserById, findUserByUsername, findUserByCredentials, updateUser, deleteUser };
}
