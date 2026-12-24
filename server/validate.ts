export type Difficulty = "Easy" | "Medium" | "Hard";

export interface ParsedTopic {
  title: string;
  unit: string;
  difficulty: Difficulty;
}

export interface ParseSyllabusResult {
  isSyllabus: boolean;
  topics: ParsedTopic[];
}

export interface KeyTerm {
  term: string;
  meaning: string;
}

export interface TopicNotes {
  summary: string;
  keyPoints: string[];
  keyTerms: KeyTerm[];
  examTip: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  concept: string;
}

export interface TopicContentResult {
  notes: TopicNotes;
  quiz: QuizQuestion[];
}

export interface RetakeQuizResult {
  quiz: QuizQuestion[];
}

const VALID_DIFFICULTIES = new Set<string>(["Easy", "Medium", "Hard"]);
const BANNED_OPTION_PATTERN = /\b(all|none)\s+of\s+the\s+(above|these|following)\b/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function cleanString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function validateParseSyllabus(raw: unknown): { ok: true; data: ParseSyllabusResult } | { ok: false; error: string } {
  if (!isRecord(raw)) {
    return { ok: false, error: "Response must be a JSON object." };
  }
  if (typeof raw.isSyllabus !== "boolean") {
    return { ok: false, error: "isSyllabus must be a boolean." };
  }
  if (!raw.isSyllabus) {
    return { ok: true, data: { isSyllabus: false, topics: [] } };
  }
  if (!Array.isArray(raw.topics)) {
    return { ok: false, error: "topics must be an array." };
  }
  if (raw.topics.length < 5 || raw.topics.length > 20) {
    return { ok: false, error: `Expected 5 to 20 topics, got ${raw.topics.length}.` };
  }

  const topics: ParsedTopic[] = [];
  for (let i = 0; i < raw.topics.length; i += 1) {
    const item = raw.topics[i];
    if (!isRecord(item)) {
      return { ok: false, error: `Topic at index ${i} must be an object.` };
    }
    const title = cleanString(item.title);
    if (!title) {
      return { ok: false, error: `Topic at index ${i} is missing a title.` };
    }
    if (typeof item.unit !== "string") {
      return { ok: false, error: `Topic at index ${i} must have a string unit.` };
    }
    if (typeof item.difficulty !== "string" || !VALID_DIFFICULTIES.has(item.difficulty)) {
      return { ok: false, error: `Topic at index ${i} has invalid difficulty.` };
    }
    topics.push({
      title: title.slice(0, 140),
      unit: item.unit.trim().slice(0, 80),
      difficulty: item.difficulty as Difficulty,
    });
  }

  return { ok: true, data: { isSyllabus: true, topics } };
}

export function validateQuizArray(rawQuiz: unknown): { ok: true; data: QuizQuestion[] } | { ok: false; error: string } {
  if (!Array.isArray(rawQuiz)) {
    return { ok: false, error: "quiz must be an array." };
  }
  if (rawQuiz.length !== 5) {
    return { ok: false, error: `Expected exactly 5 quiz questions, got ${rawQuiz.length}.` };
  }

  const questions: QuizQuestion[] = [];
  for (let i = 0; i < rawQuiz.length; i += 1) {
    const item = rawQuiz[i];
    if (!isRecord(item)) {
      return { ok: false, error: `Question ${i + 1} must be an object.` };
    }
    const question = cleanString(item.question);
    const explanation = cleanString(item.explanation);
    const concept = cleanString(item.concept);

    if (!question) return { ok: false, error: `Question ${i + 1} is missing text.` };
    if (!explanation) return { ok: false, error: `Question ${i + 1} is missing an explanation.` };
    if (!concept) return { ok: false, error: `Question ${i + 1} is missing a concept.` };

    if (!Array.isArray(item.options) || item.options.length !== 4) {
      return { ok: false, error: `Question ${i + 1} must have exactly 4 options.` };
    }

    const options: string[] = [];
    const seen = new Set<string>();
    for (let j = 0; j < item.options.length; j += 1) {
      const opt = cleanString(item.options[j]);
      if (!opt) {
        return { ok: false, error: `Question ${i + 1} option ${j + 1} is empty.` };
      }
      if (BANNED_OPTION_PATTERN.test(opt)) {
        return { ok: false, error: `Question ${i + 1} option ${j + 1} uses forbidden phrase.` };
      }
      const normalized = opt.toLowerCase().replace(/\s+/g, " ");
      if (seen.has(normalized)) {
        return { ok: false, error: `Question ${i + 1} has duplicate options.` };
      }
      seen.add(normalized);
      options.push(opt);
    }

    if (
      typeof item.correctIndex !== "number" ||
      !Number.isInteger(item.correctIndex) ||
      item.correctIndex < 0 ||
      item.correctIndex > 3
    ) {
      return { ok: false, error: `Question ${i + 1} has invalid correctIndex.` };
    }

    questions.push({
      question,
      options,
      correctIndex: item.correctIndex,
      explanation,
      concept,
    });
  }

  return { ok: true, data: questions };
}

export function validateTopicContent(raw: unknown): { ok: true; data: TopicContentResult } | { ok: false; error: string } {
  if (!isRecord(raw)) {
    return { ok: false, error: "Response must be a JSON object." };
  }
  if (!isRecord(raw.notes)) {
    return { ok: false, error: "notes must be an object." };
  }

  const summary = cleanString(raw.notes.summary);
  if (!summary) {
    return { ok: false, error: "notes.summary is missing." };
  }

  if (!Array.isArray(raw.notes.keyPoints) || raw.notes.keyPoints.length !== 5) {
    return { ok: false, error: "notes.keyPoints must have exactly 5 items." };
  }
  const keyPoints: string[] = [];
  for (let i = 0; i < raw.notes.keyPoints.length; i += 1) {
    const pt = cleanString(raw.notes.keyPoints[i]);
    if (!pt) return { ok: false, error: `notes.keyPoints[${i}] is empty.` };
    keyPoints.push(pt);
  }

  if (!Array.isArray(raw.notes.keyTerms) || raw.notes.keyTerms.length < 3 || raw.notes.keyTerms.length > 5) {
    return { ok: false, error: "notes.keyTerms must have 3 to 5 items." };
  }
  const keyTerms: KeyTerm[] = [];
  for (let i = 0; i < raw.notes.keyTerms.length; i += 1) {
    const item = raw.notes.keyTerms[i];
    if (!isRecord(item)) {
      return { ok: false, error: `notes.keyTerms[${i}] must be an object.` };
    }
    const term = cleanString(item.term);
    const meaning = cleanString(item.meaning);
    if (!term || !meaning) {
      return { ok: false, error: `notes.keyTerms[${i}] must have term and meaning.` };
    }
    keyTerms.push({ term, meaning });
  }

  const examTip = cleanString(raw.notes.examTip);
  if (!examTip) {
    return { ok: false, error: "notes.examTip is missing." };
  }

  const quizResult = validateQuizArray(raw.quiz);
  if (!quizResult.ok) {
    return quizResult;
  }

  return {
    ok: true,
    data: {
      notes: { summary, keyPoints, keyTerms, examTip },
      quiz: quizResult.data,
    },
  };
}

export function validateRetakeQuiz(raw: unknown): { ok: true; data: RetakeQuizResult } | { ok: false; error: string } {
  if (!isRecord(raw)) {
    return { ok: false, error: "Response must be a JSON object." };
  }
  const quizResult = validateQuizArray(raw.quiz);
  if (!quizResult.ok) {
    return quizResult;
  }
  return { ok: true, data: { quiz: quizResult.data } };
}
