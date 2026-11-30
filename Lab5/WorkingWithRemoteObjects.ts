const assignment = {
  id: 1,
  title: "NodeJS Assignment",
  description: "Create a NodeJS server with ExpressJS",
  due: "2021-10-10",
  completed: false,
  score: 0,
};

const module = {
  id: "1",
  name: "Introduction to Node.js",
  description: "Learn Express HTTP routes",
  course: "Web Development",
};

export default function WorkingWithRemoteObjects(app) {
  const getAssignment = (req, res) => {
    res.json(assignment);
  };
  app.get("/lab5/assignment", cors(), getAssignment);

  const getAssignmentTitle = (req, res) => {
    res.json(assignment.title);
  };
  app.get("/lab5/assignment/title", getAssignmentTitle);

  const setAssignmentTitle = (req, res) => {
    assignment.title = req.params.newTitle;
    res.json(assignment);
  };
  app.get("/lab5/assignment/title/:newTitle", cors(), setAssignmentTitle);

  app.get("/lab5/assignment/score/:newScore", (req, res) => {
    const score = Number(req.params.newScore);
    if (!Number.isFinite(score)) {
      return res.status(400).json({ error: "Score must be a number" });
    }
    assignment.score = score;
    res.json(assignment);
  });

  app.get("/lab5/assignment/completed/:completed", (req, res) => {
    const { completed } = req.params;
    if (completed !== "true" && completed !== "false") {
      return res.status(400).json({ error: "Completed must be true or false" });
    }
    assignment.completed = completed === "true";
    res.json(assignment);
  });

  app.get("/lab5/module", (req, res) => {
    res.json(module);
  });

  app.get("/lab5/module/name", (req, res) => {
    res.json(module.name);
  });

  app.get("/lab5/module/name/:newName", (req, res) => {
    module.name = req.params.newName;
    res.json(module);
  });

  app.get("/lab5/module/description/:newDescription", (req, res) => {
    module.description = req.params.newDescription;
    res.json(module);
  });
}
import cors from "cors";

