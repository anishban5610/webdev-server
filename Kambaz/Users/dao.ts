import { v4 as uuidv4 } from "uuid";
import type database from "../Database";

export type User = (typeof database.users)[number] & { dob?: string };
export type UserUpdates = Partial<Pick<User, "username" | "password" | "firstName" | "lastName" | "email" | "dob">>;

export default function UsersDao(db: typeof database) {
  const findUserById = (id: string): User | undefined => db.users.find((user) => user._id === id);
  const findUserByUsername = (username: string) =>
    db.users.find((user) => user.username === username);
  const findUserByCredentials = (username: string, password: string) =>
    db.users.find((user) => user.username === username && user.password === password);

  const createUser = ({ username, password }: Pick<User, "username" | "password">): User => {
    const user = {
      _id: uuidv4(), username, password, firstName: "", lastName: "",
      email: "", role: "STUDENT", loginId: "", section: "", lastActivity: "", totalActivity: "",
    };
    db.users.push(user);
    return user;
  };

  const updateUser = (id: string, updates: UserUpdates) => {
    db.users = db.users.map((user) => user._id === id ? { ...user, ...updates } : user);
  };

  return { findUserById, findUserByUsername, findUserByCredentials, createUser, updateUser };
}
