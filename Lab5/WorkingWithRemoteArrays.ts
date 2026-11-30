import cors from "cors";

let todos = [
  { id: 1, title: "Task 1", completed: false, description: "Create a NodeJS server with ExpressJS" },
  { id: 2, title: "Task 2", completed: true, description: "" },
  { id: 3, title: "Task 3", completed: false, description: "" },
  { id: 4, title: "Task 4", completed: true, description: "" },
];
export default function WorkingWithRemoteArrays(app) {
  const nextTodoId = () => Math.max(Date.now(), (todos[todos.length - 1]?.id ?? 0) + 1);

  const getTodos = (req, res) => {
    const results = req.query.completed === "true"
      ? todos.filter((todo) => todo.completed === true)
      : todos;
    res.json(results);
  };
  const getTodoById = (req, res) => {
    const { id } = req.params;
    const todo = todos.find((t) => t.id === Number(id));
    if (!todo) {
      return res.status(404).json({ error: "Todo not found" });
    }
    res.json(todo);
  };
  const createNewTodo = (req, res) => {
    const newTodo = {
      id: nextTodoId(),
      title: "New Task",
      completed: false,
      description: "",
    };
    todos.push(newTodo);
    res.json(todos);
  };
  const postNewTodo = (req, res) => {
    const { title, completed, description = "" } = req.body ?? {};
    if (typeof title !== "string" || typeof completed !== "boolean" || typeof description !== "string") {
      return res.status(400).json({ error: "Expected a title, completion status, and optional description" });
    }
    const newTodo = { ...req.body, title, completed, description, id: nextTodoId() };
    todos.push(newTodo);
    res.json(newTodo);
  };
  const updateTodoTitle = (req, res) => {
    const { id, title } = req.params;
    const todo = todos.find((t) => t.id === Number(id));
    if (!todo) {
      return res.status(404).json({ error: "Todo not found" });
    }
    todo.title = title;
    res.json(todos);
  };

  const updateTodoCompleted = (req, res) => {
    const { id, completed } = req.params;
    const todo = todos.find((t) => t.id === Number(id));
    if (!todo) {
      return res.status(404).json({ error: "Todo not found" });
    }
    if (completed !== "true" && completed !== "false") {
      return res.status(400).json({ error: "Completed must be true or false" });
    }
    todo.completed = completed === "true";
    res.json(todos);
  };

  const updateTodoDescription = (req, res) => {
    const { id, description } = req.params;
    const todo = todos.find((t) => t.id === Number(id));
    if (!todo) {
      return res.status(404).json({ error: "Todo not found" });
    }
    todo.description = description;
    res.json(todos);
  };

  const removeTodo = (req, res) => {
    const id = Number(req.params.id);
    todos = todos.filter((todo) => todo.id !== id);
    res.json(todos);
  };

  const deleteTodo = (req, res) => {
    const { id } = req.params;
    const todoIndex = todos.findIndex((todo) => todo.id === Number(id));
    if (todoIndex === -1) {
      return res.status(404).json({ message: `Unable to delete Todo with ID ${id}` });
    }
    todos.splice(todoIndex, 1);
    res.sendStatus(200);
  };

  const updateTodo = (req, res) => {
    const id = Number(req.params.id);
    const index = todos.findIndex((todo) => todo.id === id);
    if (index === -1) {
      return res.status(404).json({ message: `Unable to update Todo with ID ${req.params.id}` });
    }
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ error: "Expected a todo object" });
    }
    todos[index] = { ...todos[index], ...req.body, id };
    res.sendStatus(200);
  };

  app.get("/lab5/todos", cors(), getTodos);
  app.get("/lab5/todos/create", cors(), createNewTodo);
  app.post("/lab5/todos", postNewTodo);
  app.get("/lab5/todos/:id/title/:title", updateTodoTitle);
  app.get("/lab5/todos/:id/completed/:completed", updateTodoCompleted);
  app.get("/lab5/todos/:id/description/:description", updateTodoDescription);
  app.get("/lab5/todos/:id/delete", cors(), removeTodo);
  app.delete("/lab5/todos/:id", deleteTodo);
  app.put("/lab5/todos/:id", updateTodo);
  app.get("/lab5/todos/:id", getTodoById);
}

