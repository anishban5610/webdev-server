import { v4 as uuidv4 } from "uuid";
import model from "./model";

export const findAllTodos = () => model.find();
export const findCompletedTodos = () => model.find({ completed: true });
export const findTodoById = (id: string) => model.findById(id);
export const createTodo = (title: string) => model.create({ _id: uuidv4(), title });
export const updateTodo = (id: string, completed: boolean) =>
  model.findByIdAndUpdate(id, { $set: { completed } }, { returnDocument: "after" });
export const deleteTodo = (id: string) => model.findByIdAndDelete(id);
