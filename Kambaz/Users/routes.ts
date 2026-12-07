import { Router, type Express, type Request, type Response, type NextFunction } from "express";
import UsersDao from "./dao";
import seedUsers from "../Database/users.json";

import model from "./model";
import { userRoles } from "./schema";

type User = InstanceType<typeof model>;
const sampleEmails = new Map(seedUsers.map(({ _id, email }) => [_id, email]));

type UserUpdates = Partial<{
  username: string;
  password: string;
  firstName: string;
  lastName: string;
  email: string;
  dob: string;
  role: User["role"];
}>;

declare module "express-session" {
  interface SessionData {
    userId: string;
  }
}

function publicUser(document: User) {
  const { password, demoAccount, ...user } = document.toObject();
  return user;
}

function directoryUser(user: User) {
  const { _id, username, firstName, lastName, role, email } = user;
  return {
    _id, username, firstName, lastName, role,
    email: email === sampleEmails.get(_id) ? email : undefined,
    demoEditable: user.demoAccount && role === "USER",
  };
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

export default function UserRoutes(app: Express) {
  const dao = UsersDao();
  const production = (process.env.SERVER_ENV ?? process.env.NODE_ENV) === "production";
  const cookie = { httpOnly: true, secure: production, sameSite: production ? "none" : "lax" } as const;
  const router = Router();
  async function isAdmin(req: Request) {
    return Boolean(req.session.userId && (await dao.findUserById(req.session.userId))?.role === "ADMIN");
  }

  router.get("/", async (req, res) => {
    const { role, name } = req.query;
    const selectedRole = userRoles.find((option) => option === role);
    if (role && !selectedRole) return res.status(400).json({ message: "Invalid role" });
    const users = await dao.findAllUsers({
      role: selectedRole,
      name: typeof name === "string" ? name.trim() : undefined,
    });
    res.json(await isAdmin(req) ? users.map(publicUser) : users.map(directoryUser));
  });

  router.post("/", async (req, res) => {
    const admin = await isAdmin(req);
    const { username, password, firstName, lastName, email, role } = req.body ?? {};
    if (typeof username !== "string" || !username.trim() || typeof password !== "string" || !password) {
      return res.status(400).json({ message: "Username and password are required" });
    }
    const user = await dao.createUser({
      username: username.trim(), password, firstName, lastName, email,
      ...(admin ? { role } : { demoAccount: true }),
    });
    res.status(201).json(publicUser(user));
  });

  router.post("/signin", async (req, res, next) => {
    const { username, password } = req.body ?? {};
    if (typeof username !== "string" || !username.trim() || typeof password !== "string" || !password) {
      return res.status(400).json({ message: "Username and password are required" });
    }
    const user = await dao.findUserByCredentials(username.trim(), password);
    if (!user) {
      return res.status(401).json({ message: "Invalid username or password" });
    }
    startSession(req, res, next, user);
  });

  router.post("/signup", async (req, res, next) => {
    const { username, password, firstName, lastName, role = "STUDENT" } = req.body ?? {};
    if (role !== "STUDENT" && role !== "FACULTY") return res.status(400).json({ message: "Invalid role" });
    if (typeof username !== "string" || !username.trim() || typeof password !== "string" || !password) {
      return res.status(400).json({ message: "Username and password are required" });
    }
    const name = username.trim();
    if (await dao.findUserByUsername(name)) {
      return res.status(400).json({ message: "Username already in use" });
    }
    const user = await dao.createUser({ username: name, password, firstName, lastName, role });
    startSession(req, res, next, user, 201);
  });

  router.post("/signout", (req, res, next) => {
    req.session.destroy((error) => {
      if (error) return next(error);
      res.clearCookie("kambaz.sid", cookie).sendStatus(204);
    });
  });

  router.get("/profile", async (req, res) => {
    const user = req.session.userId && await dao.findUserById(req.session.userId);
    if (!user) return res.status(401).json({ message: "Sign in to view your profile" });
    res.json(publicUser(user));
  });

  router.put("/:userId", async (req, res) => {
    const { userId } = req.params;
    const admin = await isAdmin(req);
    const canEditProfile = req.session.userId === userId || admin;
    const demoOnly = !canEditProfile && (await dao.findUserById(userId))?.demoAccount;
    if (!canEditProfile && !demoOnly) return res.sendStatus(403);

    const updates: UserUpdates = {};
    const editableFields = canEditProfile
      ? ["username", "password", "firstName", "lastName", "email", "dob"] as const
      : ["firstName", "lastName"] as const;
    for (const field of editableFields) {
      const value = req.body?.[field];
      if (value === undefined) continue;
      if (typeof value !== "string") return res.status(400).json({ message: `Invalid ${field}` });
      updates[field] = value;
    }
    if (admin && req.body?.role !== undefined) {
      updates.role = req.body.role;
    }
    if (updates.username !== undefined) {
      updates.username = updates.username.trim();
      if (!updates.username) return res.status(400).json({ message: "Username is required" });
      const existing = await dao.findUserByUsername(updates.username);
      if (existing && existing._id !== userId) {
        return res.status(400).json({ message: "Username already in use" });
      }
    }
    if (updates.password === "") return res.status(400).json({ message: "Password is required" });

    const { dob, ...fields } = updates;
    const user = await dao.updateUser(userId, {
      ...fields,
      ...(dob === undefined ? {} : { dob: dob ? new Date(dob) : null }),
      ...(fields.role && fields.role !== "USER" ? { demoAccount: false } : {}),
    }, !canEditProfile);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(canEditProfile ? publicUser(user) : directoryUser(user));
  });

  router.get("/:userId", async (req, res) => {
    const { userId } = req.params;
    const user = await dao.findUserById(userId);
    if (!user) return res.sendStatus(404);
    const canReadProfile = req.session.userId === userId || await isAdmin(req);
    res.json(canReadProfile ? publicUser(user) : directoryUser(user));
  });

  router.delete("/:userId", async (req, res, next) => {
    const deletingSelf = req.session.userId === req.params.userId;
    const canDeleteProfile = deletingSelf || await isAdmin(req);
    const user = await dao.deleteUser(req.params.userId, !canDeleteProfile);
    if (!user) return res.sendStatus(canDeleteProfile ? 404 : 403);
    if (!deletingSelf) return canDeleteProfile ? res.sendStatus(204) : res.json(directoryUser(user));
    req.session.destroy((error) => {
      if (error) return next(error);
      res.clearCookie("kambaz.sid", cookie).sendStatus(204);
    });
  });

  app.use("/api/users", router);
}

