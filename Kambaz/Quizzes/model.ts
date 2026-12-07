import { Schema, model } from "mongoose";

export const quizTypes = ["Graded Quiz", "Practice Quiz", "Graded Survey", "Ungraded Survey"] as const;
export const assignmentGroups = ["Quizzes", "Exams", "Assignments", "Project"] as const;
export const questionTypes = ["multiple-choice", "true-false", "fill-in-the-blank"] as const;

const questionSchema = new Schema({
  _id: String,
  type: { type: String, enum: questionTypes, required: true },
  title: { type: String, required: true, trim: true },
  prompt: { type: String, required: true },
  points: { type: Number, required: true, min: 0 },
  choices: { type: [String], default: [] },
  answers: { type: [String], required: true },
}, { id: false });

const quizSchema = new Schema({
  course: { type: String, required: true, index: true },
  title: { type: String, default: "New Quiz", required: true, trim: true },
  description: { type: String, default: "" },
  published: { type: Boolean, default: false },
  quizType: { type: String, enum: quizTypes, default: "Graded Quiz" },
  assignmentGroup: { type: String, enum: assignmentGroups, default: "Quizzes" },
  shuffleAnswers: { type: Boolean, default: true },
  timeLimit: { type: Number, default: 20, min: 0, validate: Number.isInteger },
  multipleAttempts: { type: Boolean, default: false },
  maxAttempts: { type: Number, default: 1, min: 1, validate: Number.isInteger },
  showCorrectAnswers: { type: Boolean, default: true },
  accessCode: { type: String, default: "" },
  oneQuestionAtATime: { type: Boolean, default: true },
  webcamRequired: { type: Boolean, default: false },
  lockQuestions: { type: Boolean, default: false },
  due: Date,
  available: Date,
  until: Date,
  questions: { type: [questionSchema], default: [] },
});

export const Quiz = model("Quiz", quizSchema);

const answerSchema = new Schema({
  questionId: String,
  title: String,
  prompt: String,
  answer: String,
  correct: Boolean,
  correctAnswers: [String],
  points: Number,
  earned: Number,
}, { _id: false });

const resultSchema = new Schema({
  submittedAt: Date,
  points: Number,
  score: Number,
  answers: [answerSchema],
}, { _id: false });

const attemptSchema = new Schema({
  quiz: { type: Schema.Types.ObjectId, required: true },
  course: { type: String, required: true, index: true },
  user: { type: String, required: true, index: true },
  completed: { type: Number, default: 0 },
  latest: resultSchema,
  active: new Schema({
    id: String,
    endsAt: Date,
    answers: { type: Map, of: String },
    snapshot: quizSchema,
  }, { _id: false }),
}, { optimisticConcurrency: true });
attemptSchema.index({ quiz: 1, user: 1 }, { unique: true });

export const QuizAttempt = model("QuizAttempt", attemptSchema);
