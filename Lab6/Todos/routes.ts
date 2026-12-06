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
  const todos = req.query.completed === "true"
    ? await dao.findCompletedTodos()
    : await dao.findAllTodos();
  res.json(todos);
});
router.get("/completed", async (_req, res) => res.json(await dao.findCompletedTodos()));

router.get("/:id", async (req, res) => {
  const todo = await dao.findTodoById(req.params.id);
  return todo ? res.json(todo) : res.sendStatus(404);
});

router.post("/", async (req, res) => {
  const title = req.body?.title;
  if (typeof title !== "string" || !title.trim()) {
    return res.status(400).json({ message: "Enter a todo title." });
  }
  return res.status(201).json(await dao.createTodo(title.trim()));
});

router.route("/:id").patch(updateTodo).put(updateTodo);

async function updateTodo(req: Request<{ id: string }>, res: Response) {
  const completed = req.body?.completed;
  if (typeof completed !== "boolean") {
    return res.status(400).json({ message: "Completed must be a boolean." });
  }
  const todo = await dao.updateTodo(req.params.id, completed);
  return todo ? res.json(todo) : res.sendStatus(404);
}

router.delete("/:id", async (req, res) => {
  const todo = await dao.deleteTodo(req.params.id);
  return res.sendStatus(todo ? 204 : 404);
});

export default router;
