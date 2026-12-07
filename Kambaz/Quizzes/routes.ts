import { randomUUID } from "node:crypto";
import { Router, type Express } from "express";
import { courseAccess } from "../Courses/access";
import { Quiz, QuizAttempt, questionTypes } from "./model";
import { richText, shuffle } from "./content";

type QuizDocument = InstanceType<typeof Quiz>;
type Attempt = InstanceType<typeof QuizAttempt>;
type Snapshot = NonNullable<NonNullable<Attempt["active"]>["snapshot"]>;

const booleanFields = [
  "shuffleAnswers", "multipleAttempts", "showCorrectAnswers", "oneQuestionAtATime",
  "webcamRequired", "lockQuestions",
] as const;
const stringFields = ["title", "quizType", "assignmentGroup", "accessCode", "description"] as const;
const dateFields = ["due", "available", "until"] as const;

function quizSettings(body: Record<string, unknown>, quiz: QuizDocument) {
  for (const field of booleanFields) {
    if (typeof body[field] === "boolean") quiz[field] = body[field];
  }
  for (const field of stringFields) {
    const value = body[field];
    if (typeof value === "string") quiz.set(field, field === "description" ? richText(value) : value);
  }
  for (const field of ["timeLimit", "maxAttempts"] as const) {
    if (typeof body[field] === "number") quiz[field] = body[field];
  }
  for (const field of dateFields) {
    if (body[field] === null || typeof body[field] === "string") quiz.set(field, body[field] || null);
  }
  if (quiz.available && quiz.until && quiz.available > quiz.until) return "Until must be after availability begins";
  return null;
}

function parseQuestions(value: unknown) {
  if (!Array.isArray(value)) return null;
  const ids = new Set<string>();
  const questions = [];
  for (const question of value) {
    if (!question || typeof question._id !== "string" || !/^[\w-]{1,80}$/.test(question._id)
      || ids.has(question._id) || !questionTypes.includes(question.type)
      || typeof question.title !== "string" || !question.title.trim()
      || typeof question.prompt !== "string" || !question.prompt.trim()
      || !Number.isFinite(question.points) || question.points < 0
      || !Array.isArray(question.choices) || !Array.isArray(question.answers)
      || [...question.choices, ...question.answers].some((answer) => typeof answer !== "string" || !answer.trim())) {
      return null;
    }
    const choices: string[] = question.type === "true-false" ? ["True", "False"]
      : question.type === "multiple-choice" ? question.choices : [];
    const answers: string[] = question.answers;
    if (!answers.length || (question.type !== "fill-in-the-blank" &&
      (choices.length < 2 || new Set(choices).size !== choices.length || answers.length !== 1
        || !choices.includes(answers[0])))) return null;
    ids.add(question._id);
    questions.push({
      _id: question._id, type: question.type, title: question.title.trim(),
      prompt: richText(question.prompt), points: question.points, choices, answers,
    });
  }
  return questions;
}

function totals(quiz: QuizDocument | Snapshot) {
  return {
    points: quiz.questions.reduce((sum, question) => sum + question.points, 0),
    questionCount: quiz.questions.length,
  };
}

function summary(quiz: QuizDocument) {
  return {
    _id: quiz.id, title: quiz.title, published: quiz.published,
    due: quiz.due, available: quiz.available, until: quiz.until, ...totals(quiz),
  };
}

function delivery(quiz: QuizDocument | Snapshot) {
  return {
    title: quiz.title, description: quiz.description, oneQuestionAtATime: quiz.oneQuestionAtATime,
    webcamRequired: quiz.webcamRequired, lockQuestions: quiz.lockQuestions,
    questions: quiz.questions.map(({ _id, type, title, prompt, points, choices }) => ({
      _id, type, title, prompt, points, choices,
    })),
  };
}

function grade(quiz: QuizDocument | Snapshot, answers: Record<string, string>, preview = false) {
  const results = quiz.questions.map((question) => {
    const answer = answers[question._id ?? ""] ?? "";
    const correct = question.type === "fill-in-the-blank"
      ? question.answers.some((expected) => expected.trim().toLowerCase() === answer.trim().toLowerCase())
      : question.answers.includes(answer);
    return {
      questionId: question._id, title: question.title, prompt: question.prompt, answer, correct,
      points: question.points, earned: correct ? question.points : 0,
      correctAnswers: preview || quiz.showCorrectAnswers ? question.answers : [],
    };
  });
  return {
    submittedAt: new Date(), points: totals(quiz).points,
    score: results.reduce((sum, answer) => sum + answer.earned, 0), answers: results,
  };
}

function windowOpen(quiz: QuizDocument) {
  const now = new Date();
  return (!quiz.available || quiz.available <= now) && (!quiz.until || now < quiz.until);
}

function limit(quiz: QuizDocument) {
  return quiz.multipleAttempts ? quiz.maxAttempts : 1;
}

function submittedAnswers(body: unknown) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return {};
  return Object.fromEntries(Object.entries(body).filter(([, answer]) => typeof answer === "string")) as Record<string, string>;
}

async function finish(attempt: Attempt) {
  if (!attempt.active?.snapshot) return;
  const snapshot = attempt.active.snapshot;
  const latest = grade(snapshot, Object.fromEntries(attempt.active.answers ?? []));
  attempt.set({ latest, completed: attempt.completed + 1, active: undefined });
  await attempt.save();
  return latest;
}

function activeDelivery(attempt: Attempt) {
  if (!attempt.active?.snapshot) return null;
  return {
    ...delivery(attempt.active.snapshot), id: attempt.active.id, endsAt: attempt.active.endsAt,
    answers: Object.fromEntries(attempt.active.answers ?? []),
  };
}

export default function QuizRoutes(app: Express) {
  const router = Router({ mergeParams: true });
  type Params = { courseId: string; quizId: string };
  async function getQuiz(course: string, id: string) {
    return /^[a-f0-9]{24}$/i.test(id) ? Quiz.findOne({ _id: id, course }) : null;
  }

  router.get<Params>("/", async (req, res) => {
    const { courseId } = req.params;
    const access = await courseAccess(req, courseId);
    if (!access) return res.sendStatus(403);
    const quizzes = await Quiz.find({ course: courseId, ...(access.faculty ? {} : { published: true }) });
    const attempts = access.faculty ? [] : await QuizAttempt.find({ course: courseId, user: access.userId }).select("quiz latest.score");
    const scores = new Map(attempts.map((attempt) => [String(attempt.quiz), attempt.latest?.score]));
    res.json({ faculty: access.faculty, quizzes: quizzes.map((quiz) => ({ ...summary(quiz), score: scores.get(quiz.id) })) });
  });

  router.post<Params>("/", async (req, res) => {
    const { courseId } = req.params;
    if (!(await courseAccess(req, courseId))?.faculty) return res.sendStatus(403);
    const quiz = await Quiz.create({ course: courseId });
    res.status(201).json(summary(quiz));
  });

  router.use<Params>("/:quizId", async (req, res, next) => {
    const { courseId, quizId } = req.params;
    const access = await courseAccess(req, courseId);
    if (!access) return res.sendStatus(403);
    const quiz = await getQuiz(courseId, quizId);
    if (!quiz || (!access.faculty && !quiz.published)) return res.sendStatus(404);
    res.locals.quiz = quiz;
    res.locals.access = access;
    next();
  });

  const context = (locals: Record<string, unknown>) => locals as {
    quiz: QuizDocument; access: { faculty: boolean; userId: string };
  };
  const findAttempt = (quiz: QuizDocument, user: string) => QuizAttempt.findOne({ quiz: quiz._id, user });

  router.get("/:quizId", async (_req, res) => {
    const { quiz, access } = context(res.locals);
    if (access.faculty) return res.json({ faculty: true, quiz: { ...quiz.toObject(), ...totals(quiz) } });
    const attempt = await findAttempt(quiz, access.userId);
    if (attempt?.active?.endsAt && attempt.active.endsAt <= new Date()) await finish(attempt);
    res.json({
      faculty: false, quiz: { ...summary(quiz), description: quiz.description },
      webcamRequired: attempt?.active?.snapshot?.webcamRequired ?? quiz.webcamRequired,
      accessCodeRequired: Boolean(quiz.accessCode), remaining: Math.max(0, limit(quiz) - (attempt?.completed ?? 0)),
      canStart: windowOpen(quiz), active: Boolean(attempt?.active?.id), latest: attempt?.latest,
    });
  });

  router.put("/:quizId", async (req, res) => {
    const { quiz, access } = context(res.locals);
    if (!access.faculty) return res.sendStatus(403);
    const settingsError = quizSettings(req.body ?? {}, quiz);
    if (settingsError) return res.status(400).json({ message: settingsError });
    if (req.body?.questions !== undefined) {
      const questions = parseQuestions(req.body.questions);
      if (!questions) return res.status(400).json({ message: "Complete each question and select its correct answer." });
      quiz.set("questions", questions);
    }
    if (typeof req.body?.published === "boolean") quiz.published = req.body.published;
    await quiz.save();
    res.json({ ...quiz.toObject(), ...totals(quiz) });
  });

  router.delete("/:quizId", async (_req, res) => {
    const { quiz, access } = context(res.locals);
    if (!access.faculty) return res.sendStatus(403);
    await quiz.deleteOne();
    await QuizAttempt.deleteMany({ quiz: quiz._id });
    res.sendStatus(204);
  });

  router.get("/:quizId/preview", (_req, res) => {
    const { quiz, access } = context(res.locals);
    if (!access.faculty) return res.sendStatus(403);
    const data = delivery(quiz);
    if (quiz.shuffleAnswers) data.questions.forEach((question) => { question.choices = shuffle(question.choices); });
    res.json({ ...data, timeLimit: quiz.timeLimit });
  });

  router.post("/:quizId/preview", (req, res) => {
    const { quiz, access } = context(res.locals);
    if (!access.faculty) return res.sendStatus(403);
    res.json(grade(quiz, submittedAnswers(req.body?.answers), true));
  });

  router.post("/:quizId/start", async (req, res) => {
    const { quiz, access } = context(res.locals);
    if (access.faculty) return res.sendStatus(403);
    let attempt = await findAttempt(quiz, access.userId);
    if (attempt?.active?.id) {
      if (!attempt.active.endsAt || attempt.active.endsAt > new Date()) {
        if (attempt.active.snapshot?.webcamRequired && req.body?.webcamReady !== true) {
          return res.status(400).json({ message: "Enable your webcam to take this quiz." });
        }
        return res.json(activeDelivery(attempt));
      }
      await finish(attempt);
      return res.status(409).json({ message: "Your previous attempt expired and was graded. Return to quiz details." });
    }
    if (!windowOpen(quiz) || (attempt?.completed ?? 0) >= limit(quiz) || !quiz.questions.length) {
      return res.status(403).json({ message: "This quiz is closed, empty, or you have used all attempts." });
    }
    if (quiz.accessCode && req.body?.accessCode !== quiz.accessCode) {
      return res.status(403).json({ message: "Incorrect access code." });
    }
    if (quiz.webcamRequired && req.body?.webcamReady !== true) {
      return res.status(400).json({ message: "Enable your webcam to take this quiz." });
    }
    const snapshot = quiz.toObject();
    if (quiz.shuffleAnswers) snapshot.questions.forEach((question) => { question.choices = shuffle(question.choices); });
    const endsAt = Math.min(
      quiz.timeLimit ? Date.now() + quiz.timeLimit * 60_000 : Infinity,
      quiz.until?.getTime() ?? Infinity,
    );
    attempt ??= new QuizAttempt({ quiz: quiz._id, course: quiz.course, user: access.userId });
    attempt.set("active", { id: randomUUID(), snapshot, answers: {}, endsAt: Number.isFinite(endsAt) ? new Date(endsAt) : undefined });
    await attempt.save();
    res.json(activeDelivery(attempt));
  });

  router.put("/:quizId/attempt", async (req, res) => {
    const { quiz, access } = context(res.locals);
    if (access.faculty) return res.sendStatus(403);
    const attempt = await findAttempt(quiz, access.userId);
    if (!attempt?.active?.snapshot || attempt.active.id !== req.body?.id) return res.sendStatus(409);
    const active = attempt.active;
    if (active.endsAt && active.endsAt <= new Date()) {
      return res.json({ latest: await finish(attempt) });
    }
    const incoming = submittedAnswers(req.body?.answers);
    for (const question of active.snapshot!.questions) {
      const id = question._id ?? "";
      if (!Object.hasOwn(incoming, id)) continue;
      const value = incoming[id];
      if (value.length > 4000 || (value && question.type !== "fill-in-the-blank"
          && !question.choices.includes(value))) return res.sendStatus(400);
      if (active.snapshot!.lockQuestions && active.answers?.get(id)?.trim()) continue;
      active.answers?.set(id, value);
    }
    if (req.body?.submit === true) return res.json({ latest: await finish(attempt) });
    await attempt.save();
    res.json({ answers: Object.fromEntries(active.answers ?? []) });
  });

  app.use("/api/courses/:courseId/quizzes", router);
}
