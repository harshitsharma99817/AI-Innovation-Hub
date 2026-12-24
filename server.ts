import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import {
  AppGeminiError,
  generateRetakeQuizWithGemini,
  generateTopicContentWithGemini,
  parseSyllabusWithGemini,
} from "./server/gemini.ts";
import type { Difficulty } from "./server/validate.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VALID_DIFFICULTIES = new Set<string>(["Easy", "Medium", "Hard"]);

function handleError(res: express.Response, err: unknown) {
  if (err instanceof AppGeminiError) {
    res.status(err.status).json({ error: err.message, code: err.code });
    return;
  }
  res.status(500).json({
    error: "Something went wrong while contacting the study service. Please try again.",
    code: "API_ERROR",
  });
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === "production";

  app.use(express.json({ limit: "64kb" }));

  app.post("/api/parse-syllabus", async (req, res) => {
    try {
      const subject = typeof req.body?.subject === "string" ? req.body.subject.trim() : "";
      const syllabus = typeof req.body?.syllabus === "string" ? req.body.syllabus.trim() : "";

      if (!subject || subject.length > 120) {
        res.status(400).json({ error: "Please enter a subject name (up to 120 characters)." });
        return;
      }
      if (syllabus.length < 40 || syllabus.length > 8000) {
        res.status(400).json({ error: "Syllabus must be between 40 and 8,000 characters." });
        return;
      }

      const result = await parseSyllabusWithGemini(subject, syllabus);
      res.json(result);
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post("/api/topic-content", async (req, res) => {
    try {
      const subject = typeof req.body?.subject === "string" ? req.body.subject.trim() : "";
      const topicTitle = typeof req.body?.topicTitle === "string" ? req.body.topicTitle.trim() : "";
      const unit = typeof req.body?.unit === "string" ? req.body.unit.trim() : "";
      const difficultyRaw = typeof req.body?.difficulty === "string" ? req.body.difficulty : "";

      if (!subject || !topicTitle || !VALID_DIFFICULTIES.has(difficultyRaw)) {
        res.status(400).json({ error: "Invalid topic details provided." });
        return;
      }

      const result = await generateTopicContentWithGemini({
        subject: subject.slice(0, 120),
        topicTitle: topicTitle.slice(0, 160),
        unit: unit.slice(0, 80),
        difficulty: difficultyRaw as Difficulty,
      });
      res.json(result);
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post("/api/retake-quiz", async (req, res) => {
    try {
      const subject = typeof req.body?.subject === "string" ? req.body.subject.trim() : "";
      const topicTitle = typeof req.body?.topicTitle === "string" ? req.body.topicTitle.trim() : "";
      const unit = typeof req.body?.unit === "string" ? req.body.unit.trim() : "";
      const difficultyRaw = typeof req.body?.difficulty === "string" ? req.body.difficulty : "";
      const rawConcepts = Array.isArray(req.body?.missedConcepts) ? req.body.missedConcepts : [];
      const missedConcepts = rawConcepts
        .filter((c: unknown): c is string => typeof c === "string" && c.trim().length > 0)
        .map((c: string) => c.trim().slice(0, 80))
        .slice(0, 10);

      if (!subject || !topicTitle || !VALID_DIFFICULTIES.has(difficultyRaw)) {
        res.status(400).json({ error: "Invalid retake quiz details provided." });
        return;
      }

      const result = await generateRetakeQuizWithGemini({
        subject: subject.slice(0, 120),
        topicTitle: topicTitle.slice(0, 160),
        unit: unit.slice(0, 80),
        difficulty: difficultyRaw as Difficulty,
        missedConcepts,
      });
      res.json(result);
    } catch (err) {
      handleError(res, err);
    }
  });

  if (isProd) {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build output not found.");
      }
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(port, "0.0.0.0", () => {
    console.log(`Exam Planner Agent server running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
