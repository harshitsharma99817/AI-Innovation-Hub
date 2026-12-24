import type {
  Difficulty,
  ParsedTopicInput,
  RawQuizQuestion,
  TopicNotes,
} from "../types";

export class ApiRequestError extends Error {
  code: string;
  status: number;

  constructor(message: string, code: string, status: number) {
    super(message);
    this.name = "ApiRequestError";
    this.code = code;
    this.status = status;
  }
}

async function postJson<T>(url: string, payload: Record<string, unknown>): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new ApiRequestError(
      "Could not connect. Check your internet connection and try again.",
      "NETWORK_ERROR",
      0,
    );
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const record = typeof data === "object" && data !== null ? (data as Record<string, unknown>) : {};
    const msg =
      typeof record.error === "string"
        ? record.error
        : response.status === 429
          ? "The free limit is reached for now. Wait one minute and try again."
          : "Something went wrong. Please try again.";
    const code = typeof record.code === "string" ? record.code : response.status === 429 ? "RATE_LIMIT" : "API_ERROR";
    throw new ApiRequestError(msg, code, response.status);
  }

  return data as T;
}

export async function parseSyllabusApi(subject: string, syllabus: string): Promise<{
  isSyllabus: boolean;
  topics: ParsedTopicInput[];
}> {
  return postJson("/api/parse-syllabus", { subject, syllabus });
}

export async function fetchTopicContentApi(params: {
  subject: string;
  topicTitle: string;
  unit: string;
  difficulty: Difficulty;
}): Promise<{
  notes: TopicNotes;
  quiz: RawQuizQuestion[];
}> {
  return postJson("/api/topic-content", params);
}

export async function fetchRetakeQuizApi(params: {
  subject: string;
  topicTitle: string;
  unit: string;
  difficulty: Difficulty;
  missedConcepts: string[];
}): Promise<{
  quiz: RawQuizQuestion[];
}> {
  return postJson("/api/retake-quiz", params);
}
