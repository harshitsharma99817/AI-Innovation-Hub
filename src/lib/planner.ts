import {
  addLocalDays,
  formatDisplayDate,
  getDatesBeforeExam,
  getLocalToday,
} from "./dates";
import type {
  AgentActivityEntry,
  AgentRevisionItem,
  Difficulty,
  ParsedTopicInput,
  PendingAgentSuggestion,
  RawQuizQuestion,
  ShuffledQuizQuestion,
  StudyDay,
  StudyPlan,
  StudyTopic,
  TopicStatus,
} from "../types";

export const SAMPLE_SUBJECT = "Database Management Systems";
export const SAMPLE_HOURS_PER_DAY = 2;
export const SAMPLE_SYLLABUS = [
  "Unit 1: Introduction to DBMS, three-level architecture, data independence, ER model",
  "Unit 2: Relational model, keys, relational algebra, SQL queries, joins",
  "Unit 3: Functional dependencies, normalization, 1NF, 2NF, 3NF, BCNF",
  "Unit 4: Transactions, ACID properties, concurrency control, deadlock",
  "Unit 5: Indexing, B+ trees, hashing, database recovery",
].join("\n");

const DIFFICULTY_MINUTES: Record<Difficulty, number> = {
  Easy: 30,
  Medium: 45,
  Hard: 60,
};

function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function buildStudyPlan(params: {
  subject: string;
  syllabus: string;
  examDate: string;
  hoursPerDay: number;
  parsedTopics: ParsedTopicInput[];
  today?: string;
}): StudyPlan {
  const today = params.today ?? getLocalToday();
  const studyDates = getDatesBeforeExam(today, params.examDate);

  if (studyDates.length === 0) {
    throw new Error("Exam date must be at least tomorrow.");
  }

  let revisionCount = 0;
  if (studyDates.length >= 7) {
    revisionCount = 2;
  } else if (studyDates.length >= 3) {
    revisionCount = 1;
  }

  const learningCount = studyDates.length - revisionCount;
  const learningDates = studyDates.slice(0, learningCount);

  const baseMinutes = params.parsedTopics.map((t) => DIFFICULTY_MINUTES[t.difficulty]);
  const baseTotal = baseMinutes.reduce((sum, m) => sum + m, 0);
  const capacity = learningCount * params.hoursPerDay * 60;

  let finalMinutes = baseMinutes;
  let timeIsShort = false;

  if (baseTotal > capacity) {
    timeIsShort = true;
    const ratio = capacity / baseTotal;
    finalMinutes = baseMinutes.map((m) => Math.max(10, Math.round((m * ratio) / 5) * 5));
  }

  const finalTotal = finalMinutes.reduce((sum, m) => sum + m, 0);

  const days: StudyDay[] = studyDates.map((date, idx) => ({
    date,
    type: idx < learningCount ? "learning" : "revision",
    topicIds: [],
  }));

  let earlierMinutes = 0;
  const topics: StudyTopic[] = params.parsedTopics.map((parsed, idx) => {
    const minutes = finalMinutes[idx];
    const rawDayIndex = Math.floor((earlierMinutes / finalTotal) * learningCount);
    const dayIndex = Math.min(Math.max(0, rawDayIndex), learningCount - 1);
    const dayDate = learningDates[dayIndex];
    const topicId = createId(`topic-${idx + 1}`);

    earlierMinutes += minutes;
    days[dayIndex].topicIds.push(topicId);

    return {
      id: topicId,
      order: idx,
      title: parsed.title,
      unit: parsed.unit,
      difficulty: parsed.difficulty,
      minutes,
      dayDate,
      status: "Not started",
    };
  });

  return {
    subject: params.subject,
    syllabus: params.syllabus,
    examDate: params.examDate,
    hoursPerDay: params.hoursPerDay,
    createdDate: today,
    timeIsShort,
    days,
    topics,
    agentRevisions: [],
    pendingSuggestions: {},
    agentActivity: [],
  };
}

export function shuffleQuizOptions(questions: RawQuizQuestion[]): ShuffledQuizQuestion[] {
  return questions.map((q) => {
    const tagged = q.options.map((text, idx) => ({
      text,
      isCorrect: idx === q.correctIndex,
    }));
    for (let i = tagged.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = tagged[i];
      tagged[i] = tagged[j];
      tagged[j] = tmp;
    }
    const newCorrectIndex = tagged.findIndex((item) => item.isCorrect);
    return {
      question: q.question,
      options: tagged.map((item) => item.text),
      correctIndex: newCorrectIndex >= 0 ? newCorrectIndex : 0,
      explanation: q.explanation,
      concept: q.concept,
    };
  });
}

export function statusFromScore(score: number): TopicStatus {
  if (score <= 2) return "Weak";
  if (score === 3) return "Okay";
  return "Strong";
}

export function scoreQuizAttempt(
  questions: ShuffledQuizQuestion[],
  answers: number[],
): { score: number; total: number; missedConcepts: string[]; newStatus: TopicStatus } {
  let score = 0;
  const missedSet = new Set<string>();
  const missedConcepts: string[] = [];

  for (let i = 0; i < questions.length; i += 1) {
    const q = questions[i];
    if (answers[i] === q.correctIndex) {
      score += 1;
    } else {
      const cleaned = q.concept.trim();
      const key = cleaned.toLowerCase();
      if (cleaned && !missedSet.has(key)) {
        missedSet.add(key);
        missedConcepts.push(cleaned);
      }
    }
  }

  return {
    score,
    total: questions.length,
    missedConcepts,
    newStatus: statusFromScore(score),
  };
}

export function getDayPlannedMinutes(plan: StudyPlan, dateStr: string): number {
  const day = plan.days.find((d) => d.date === dateStr);
  const topicMinutes = day
    ? day.topicIds.reduce((sum, id) => {
        const t = plan.topics.find((item) => item.id === id);
        return sum + (t ? t.minutes : 0);
      }, 0)
    : 0;

  const revisionMinutes = plan.agentRevisions
    .filter((r) => r.date === dateStr && r.status === "waiting")
    .reduce((sum, r) => sum + r.minutes, 0);

  return topicMinutes + revisionMinutes;
}

export function hasWaitingRevisionForTopic(plan: StudyPlan, topicId: string): boolean {
  return plan.agentRevisions.some((r) => r.topicId === topicId && r.status === "waiting");
}

/**
 * Picks the best revision date after a low quiz score:
 * - Looks at the next 3 dates after today that are strictly before the exam.
 * - Picks the date with the fewest planned minutes (earlier date wins ties).
 * - If no such date exists, picks today.
 */
export function pickRevisionDate(plan: StudyPlan, today: string = getLocalToday()): string {
  const candidates: string[] = [];
  for (let offset = 1; offset <= 3; offset += 1) {
    const candidate = addLocalDays(today, offset);
    if (candidate < plan.examDate) {
      candidates.push(candidate);
    }
  }

  if (candidates.length === 0) {
    return today;
  }

  let bestDate = candidates[0];
  let bestMinutes = getDayPlannedMinutes(plan, candidates[0]);

  for (let i = 1; i < candidates.length; i += 1) {
    const candidate = candidates[i];
    const mins = getDayPlannedMinutes(plan, candidate);
    if (mins < bestMinutes) {
      bestDate = candidate;
      bestMinutes = mins;
    }
  }

  return bestDate;
}

export function createAgentSuggestion(params: {
  plan: StudyPlan;
  topic: StudyTopic;
  score: number;
  total: number;
  missedConcepts: string[];
  today?: string;
}): PendingAgentSuggestion | null {
  if (params.score > 2) return null;
  if (hasWaitingRevisionForTopic(params.plan, params.topic.id)) return null;

  const targetDate = pickRevisionDate(params.plan, params.today);
  const missedText =
    params.missedConcepts.length > 0
      ? params.missedConcepts.join(", ")
      : "key concepts in this topic";

  const noticedText = `You scored ${params.score} out of ${params.total} in ${params.topic.title}. You missed: ${missedText}.`;
  const suggestionText = `Add a 30-minute revision of ${params.topic.title} on ${formatDisplayDate(targetDate)}.`;
  const questionText = "Should I update your plan?";

  return {
    id: createId("sug"),
    topicId: params.topic.id,
    topicTitle: params.topic.title,
    score: params.score,
    total: params.total,
    missedConcepts: params.missedConcepts,
    targetDate,
    noticedText,
    suggestionText,
    questionText,
    createdAt: new Date().toISOString(),
  };
}

export function acceptAgentSuggestion(
  plan: StudyPlan,
  suggestion: PendingAgentSuggestion,
): StudyPlan {
  if (hasWaitingRevisionForTopic(plan, suggestion.topicId)) {
    const nextPending = { ...plan.pendingSuggestions };
    delete nextPending[suggestion.topicId];
    return { ...plan, pendingSuggestions: nextPending };
  }

  const newRevision: AgentRevisionItem = {
    id: createId("rev"),
    topicId: suggestion.topicId,
    topicTitle: suggestion.topicTitle,
    date: suggestion.targetDate,
    minutes: 30,
    status: "waiting",
    createdAt: new Date().toISOString(),
    missedConcepts: suggestion.missedConcepts,
  };

  const activityEntry: AgentActivityEntry = {
    id: createId("act"),
    topicId: suggestion.topicId,
    topicTitle: suggestion.topicTitle,
    noticed: suggestion.noticedText,
    suggestion: suggestion.suggestionText,
    choice: "Accepted",
    targetDate: suggestion.targetDate,
    createdAt: new Date().toISOString(),
  };

  const nextPending = { ...plan.pendingSuggestions };
  delete nextPending[suggestion.topicId];

  // Ensure the target date exists as a day card if exam is very close (edge case: fallback today outside plan)
  const hasDayCard = plan.days.some((d) => d.date === suggestion.targetDate);
  const nextDays = hasDayCard
    ? plan.days
    : [{ date: suggestion.targetDate, type: "learning" as const, topicIds: [] }, ...plan.days].sort((a, b) =>
        a.date.localeCompare(b.date),
      );

  return {
    ...plan,
    days: nextDays,
    agentRevisions: [...plan.agentRevisions, newRevision],
    pendingSuggestions: nextPending,
    agentActivity: [activityEntry, ...plan.agentActivity],
  };
}

export function declineAgentSuggestion(
  plan: StudyPlan,
  suggestion: PendingAgentSuggestion,
): StudyPlan {
  const activityEntry: AgentActivityEntry = {
    id: createId("act"),
    topicId: suggestion.topicId,
    topicTitle: suggestion.topicTitle,
    noticed: suggestion.noticedText,
    suggestion: suggestion.suggestionText,
    choice: "Declined",
    targetDate: suggestion.targetDate,
    createdAt: new Date().toISOString(),
  };

  const nextPending = { ...plan.pendingSuggestions };
  delete nextPending[suggestion.topicId];

  return {
    ...plan,
    pendingSuggestions: nextPending,
    agentActivity: [activityEntry, ...plan.agentActivity],
  };
}

export function getRevisionDayTopics(plan: StudyPlan): StudyTopic[] {
  const weakOrNew = plan.topics.filter(
    (t) => t.status === "Weak" || t.status === "Not started",
  );
  const okay = plan.topics.filter((t) => t.status === "Okay");

  // Put Weak before Not started, then Okay
  const weak = weakOrNew.filter((t) => t.status === "Weak");
  const notStarted = weakOrNew.filter((t) => t.status === "Not started");
  return [...weak, ...notStarted, ...okay];
}

export function countDoneTopics(plan: StudyPlan): number {
  return plan.topics.filter((t) => t.status === "Okay" || t.status === "Strong").length;
}
