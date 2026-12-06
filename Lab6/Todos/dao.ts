import { v4 as uuidv4 } from "uuid";
import model from "./model";

type TodoFields = { title: string; completed: boolean };

export const findAllTodos = (completed?: boolean) =>
  model.find(completed === undefined ? {} : { completed });
export const findCompletedTodos = () => findAllTodos(true);
export const findTodoById = (id: string) => model.findById(id);
export const createTodo = (fields: TodoFields) => model.create({ _id: uuidv4(), ...fields });
export const updateTodo = (id: string, fields: Partial<TodoFields>) =>
  model.findByIdAndUpdate(id, { $set: fields }, { returnDocument: "after", runValidators: true });
export const deleteTodo = (id: string) => model.findByIdAndDelete(id);
