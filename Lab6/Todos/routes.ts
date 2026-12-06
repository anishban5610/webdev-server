import { Router, type Request, type Response } from "express";
import mongoose from "mongoose";
import * as dao from "./dao";

const router = Router();

router.use((_req, res, next) => {
  if (mongoose.connection.readyState !== mongoose.ConnectionStates.connected) {
    return res.status(503).json({ message: "MongoDB is unavailable." });
  }
  next();
});

router.get("/", async (req, res) => {
  const { completed } = req.query;
  const filter = completed === "true" ? true : completed === "false" ? false : undefined;
  res.json(await dao.findAllTodos(filter));
});
router.get("/completed", async (_req, res) => res.json(await dao.findCompletedTodos()));

router.get("/:id", async (req, res) => {
  const todo = await dao.findTodoById(req.params.id);
  return todo ? res.json(todo) : res.sendStatus(404);
});

router.post("/", async (req, res) => {
  const { title, completed = false } = req.body ?? {};
  if (typeof title !== "string" || !title.trim()) {
    return res.status(400).json({ message: "Enter a todo title." });
  }
  if (typeof completed !== "boolean") {
    return res.status(400).json({ message: "Completed must be a boolean." });
  }
  return res.status(201).json(await dao.createTodo({ title: title.trim(), completed }));
});

router.route("/:id").patch(updateTodo).put(updateTodo);

async function updateTodo(req: Request<{ id: string }>, res: Response) {
  const { title, completed } = req.body ?? {};
  if (completed !== undefined && typeof completed !== "boolean") {
    return res.status(400).json({ message: "Completed must be a boolean." });
  }
  if (title !== undefined && (typeof title !== "string" || !title.trim())) {
    return res.status(400).json({ message: "Enter a todo title." });
  }
  if (title === undefined && completed === undefined) {
    return res.status(400).json({ message: "Supply a title or completion status." });
  }
  const todo = await dao.updateTodo(req.params.id, {
    ...(title === undefined ? {} : { title: title.trim() }),
    ...(completed === undefined ? {} : { completed }),
  });
  return todo ? res.json(todo) : res.sendStatus(404);
}

router.delete("/:id", async (req, res) => {
  const todo = await dao.deleteTodo(req.params.id);
  return todo ? res.json(todo) : res.sendStatus(404);
});

export default router;
