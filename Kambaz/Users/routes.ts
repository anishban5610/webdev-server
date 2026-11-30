import { randomUUID } from "node:crypto";
import { Router, type Express, type Request, type Response, type NextFunction } from "express";
import session from "express-session";
import UsersDao, { type User, type UserUpdates } from "./dao";

declare module "express-session" {
  interface SessionData {
    userId: string;
  }
}

function publicUser({ password, ...user }: User) {
  return user;
}

function startSession(req: Request, res: Response, next: NextFunction, user: User, status = 200) {
  req.session.regenerate((error) => {
    if (error) return next(error);
    req.session.userId = user._id;
    req.session.save((error) => {
      if (error) return next(error);
      res.status(status).json(publicUser(user));
    });
  });
}

export default function UserRoutes(app: Express, db: Parameters<typeof UsersDao>[0]) {
  const dao = UsersDao(db);
  const production = (process.env.SERVER_ENV ?? process.env.NODE_ENV) === "production";
  const cookie = { httpOnly: true, secure: production, sameSite: production ? "none" : "lax" } as const;
  const router = Router();
  router.use(session({
    name: "kambaz.sid",
    secret: process.env.SESSION_SECRET || randomUUID(),
    resave: false,
    saveUninitialized: false,
    proxy: production,
    cookie,
  }));

  router.post("/signin", (req, res, next) => {
    const { username, password } = req.body ?? {};
    const user = dao.findUserByCredentials(username, password);
    if (!user) {
      return res.status(401).json({ message: "Invalid username or password" });
    }
    startSession(req, res, next, user);
  });

  router.post("/signup", (req, res, next) => {
    const { username, password } = req.body ?? {};
    if (typeof username !== "string" || !username.trim() || typeof password !== "string" || !password) {
      return res.status(400).json({ message: "Username and password are required" });
    }
    const name = username.trim();
    if (dao.findUserByUsername(name)) {
      return res.status(400).json({ message: "Username already in use" });
    }
    startSession(req, res, next, dao.createUser({ username: name, password }), 201);
  });

  router.post("/signout", (req, res, next) => {
    req.session.destroy((error) => {
      if (error) return next(error);
      res.clearCookie("kambaz.sid", cookie).sendStatus(204);
    });
  });

  router.get("/profile", (req, res) => {
    const user = dao.findUserById(req.session.userId);
    if (!user) return res.status(401).json({ message: "Sign in to view your profile" });
    res.json(publicUser(user));
  });

  router.put("/:userId", (req, res) => {
    const { userId } = req.params;
    if (!req.session.userId) return res.status(401).json({ message: "Sign in to update your profile" });
    if (req.session.userId !== userId) {
      return res.status(403).json({ message: "You can only update your own profile" });
    }

    const updates: UserUpdates = {};
    for (const field of ["username", "password", "firstName", "lastName", "email", "dob"] as const) {
      const value = req.body?.[field];
      if (value === undefined) continue;
      if (typeof value !== "string") return res.status(400).json({ message: `Invalid ${field}` });
      updates[field] = value;
    }
    if (updates.username !== undefined) {
      updates.username = updates.username.trim();
      if (!updates.username) return res.status(400).json({ message: "Username is required" });
      const existing = dao.findUserByUsername(updates.username);
      if (existing && existing._id !== userId) {
        return res.status(400).json({ message: "Username already in use" });
      }
    }
    if (updates.password === "") return res.status(400).json({ message: "Password is required" });

    dao.updateUser(userId, updates);
    const user = dao.findUserById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(publicUser(user));
  });

  app.use("/api/users", router);
}

