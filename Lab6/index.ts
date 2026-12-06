import type { Express } from "express";
import mongoose from "mongoose";
import todos from "./Todos/routes";

export default function Lab6(app: Express) {
  app.use("/api/lab6/todos", todos);
  app.get("/api/lab6/status", (_req, res) => {
    const { readyState, name } = mongoose.connection;
    const mongo = readyState === mongoose.ConnectionStates.connected;
    return res.json({
      mongo,
      database: mongo ? name : mongoose.ConnectionStates[readyState],
    });
  });
}
