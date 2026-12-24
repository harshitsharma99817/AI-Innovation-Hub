import { addLocalDays, getLocalToday } from "./dates";
import type { PersistedAppData, SetupDraft } from "../types";

const STORAGE_KEY = "exam-planner-agent-state-v1";

let memoryFallback: PersistedAppData | null = null;

export function getDefaultDraft(): SetupDraft {
  return {
    subject: "",
    syllabus: "",
    examDate: addLocalDays(getLocalToday(), 10),
    hoursPerDay: 2,
  };
}

function getDefaultData(): PersistedAppData {
  return {
    plan: null,
    draft: getDefaultDraft(),
  };
}

export function loadAppData(): PersistedAppData {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return memoryFallback ?? getDefaultData();
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return memoryFallback ?? getDefaultData();
    const parsed = JSON.parse(raw) as Partial<PersistedAppData>;
    const draft: SetupDraft = {
      subject: typeof parsed.draft?.subject === "string" ? parsed.draft.subject : "",
      syllabus: typeof parsed.draft?.syllabus === "string" ? parsed.draft.syllabus : "",
      examDate:
        typeof parsed.draft?.examDate === "string" && parsed.draft.examDate
          ? parsed.draft.examDate
          : addLocalDays(getLocalToday(), 10),
      hoursPerDay:
        typeof parsed.draft?.hoursPerDay === "number" &&
        parsed.draft.hoursPerDay >= 1 &&
        parsed.draft.hoursPerDay <= 8
          ? parsed.draft.hoursPerDay
          : 2,
    };
    const data: PersistedAppData = {
      plan: parsed.plan && Array.isArray(parsed.plan.topics) ? parsed.plan : null,
      draft,
    };
    memoryFallback = data;
    return data;
  } catch {
    return memoryFallback ?? getDefaultData();
  }
}

export function saveAppData(data: PersistedAppData): void {
  memoryFallback = data;
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
  } catch {
    // Keep working in memory if localStorage is blocked or full.
  }
}

export function clearPlanData(keepDraft: SetupDraft): PersistedAppData {
  const next: PersistedAppData = {
    plan: null,
    draft: keepDraft,
  };
  saveAppData(next);
  return next;
}
