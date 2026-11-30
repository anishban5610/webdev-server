import "dotenv/config";
import express from "express";
import Hello from "./Hello";
import Lab5 from "./Lab5/index";
import cors from "cors";
import db from "./Kambaz/Database";
import UserRoutes from "./Kambaz/Users/routes";
import CourseRoutes from "./Kambaz/Courses/routes";
import ModuleRoutes from "./Kambaz/Modules/routes";
import AssignmentRoutes from "./Kambaz/Assignments/routes";
const app = express();
app.use(cors((req, callback) => {
  const accountRoute = req.path.startsWith("/api/users/");
  callback(null, accountRoute
    ? { origin: process.env.CLIENT_URL || process.env.CLIENT_ORIGIN || "http://localhost:3000", credentials: true }
    : {});
}));
app.use(express.json());
UserRoutes(app, db);
CourseRoutes(app, db);
ModuleRoutes(app, db);
AssignmentRoutes(app, db);
Lab5(app);
Hello(app);
app.listen(Number(process.env.PORT) || 4000);
