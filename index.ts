import "dotenv/config";
import express from "express";
import Hello from "./Hello";
import Lab5 from "./Lab5/index";
import Lab6 from "./Lab6/index";
import cors from "cors";
import { randomUUID } from "node:crypto";
import session from "express-session";
import UserRoutes from "./Kambaz/Users/routes";
import CourseRoutes from "./Kambaz/Courses/routes";
import ModuleRoutes from "./Kambaz/Modules/routes";
import AssignmentRoutes from "./Kambaz/Assignments/routes";
import mongoose from "mongoose";

const production = (process.env.SERVER_ENV ?? process.env.NODE_ENV) === "production";
const connectionString = process.env.DATABASE_CONNECTION_STRING ||
  (production ? undefined : "mongodb://127.0.0.1:27017/kambaz");
if (!connectionString || (production && !process.env.SESSION_SECRET)) {
  throw new Error("Configure DATABASE_CONNECTION_STRING and SESSION_SECRET for production.");
}

const app = express();
app.use(cors((req, callback) => {
  const accountRoute = req.path === "/api/users" || req.path.startsWith("/api/users/");
  callback(null, accountRoute
    ? { origin: process.env.CLIENT_URL || process.env.CLIENT_ORIGIN || "http://localhost:3000", credentials: true }
    : {});
}));
app.use(express.json());
app.use("/api/users", session({
  name: "kambaz.sid",
  secret: process.env.SESSION_SECRET || randomUUID(),
  resave: false,
  saveUninitialized: false,
  proxy: production,
  cookie: { httpOnly: true, secure: production, sameSite: production ? "none" : "lax" },
}));
UserRoutes(app);
CourseRoutes(app);
ModuleRoutes(app);
AssignmentRoutes(app);
Lab5(app);
Lab6(app);
Hello(app);
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
    return res.status(400).json({ message: "Invalid document fields" });
  }
  if (error instanceof Error && "code" in error && error.code === 11000) {
    return res.status(409).json({ message: "A record with those details already exists" });
  }
  console.error("Request failed:", error instanceof Error ? error.name : "Unknown error");
  res.status(500).json({ message: "Unable to complete request" });
});

await mongoose.connect(connectionString, { serverSelectionTimeoutMS: 5000 });
app.listen(Number(process.env.PORT) || 4000);
