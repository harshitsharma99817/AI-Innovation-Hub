export type Difficulty = "Easy" | "Medium" | "Hard";

export type TopicStatus = "Not started" | "Weak" | "Okay" | "Strong";

export interface ParsedTopicInput {
  title: string;
  unit: string;
  difficulty: Difficulty;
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

export interface RawQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  concept: string;
}

export interface ShuffledQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  concept: string;
}

export interface QuizAttemptResult {
  score: number;
  total: number;
  questions: ShuffledQuizQuestion[];
  answers: number[];
  missedConcepts: string[];
  completedAt: string;
  isRetake: boolean;
}

export interface TopicContentCache {
  notes: TopicNotes;
  initialQuiz: RawQuizQuestion[];
}

export interface StudyTopic {
  id: string;
  order: number;
  title: string;
  unit: string;
  difficulty: Difficulty;
  minutes: number;
  dayDate: string; // YYYY-MM-DD local date
  status: TopicStatus;
  content?: TopicContentCache;
  lastAttempt?: QuizAttemptResult;
  activeQuiz?: {
    questions: ShuffledQuizQuestion[];
    answers: Array<number | null>;
    isRetake: boolean;
  };
}

export interface StudyDay {
  date: string; // YYYY-MM-DD local date
  type: "learning" | "revision";
  topicIds: string[];
}

export interface AgentRevisionItem {
  id: string;
  topicId: string;
  topicTitle: string;
  date: string; // YYYY-MM-DD local date
  minutes: number; // Always 30
  status: "waiting" | "done";
  createdAt: string;
  missedConcepts: string[];
}

export interface PendingAgentSuggestion {
  id: string;
  topicId: string;
  topicTitle: string;
  score: number;
  total: number;
  missedConcepts: string[];
  targetDate: string; // YYYY-MM-DD local date
  noticedText: string;
  suggestionText: string;
  questionText: string;
  createdAt: string;
}

export interface AgentActivityEntry {
  id: string;
  topicId: string;
  topicTitle: string;
  noticed: string;
  suggestion: string;
  choice: "Accepted" | "Declined";
  targetDate: string;
  createdAt: string;
}

export interface StudyPlan {
  subject: string;
  syllabus: string;
  examDate: string; // YYYY-MM-DD local date
  hoursPerDay: number;
  createdDate: string; // YYYY-MM-DD local date
  timeIsShort: boolean;
  days: StudyDay[];
  topics: StudyTopic[];
  agentRevisions: AgentRevisionItem[];
  pendingSuggestions: Record<string, PendingAgentSuggestion>;
  agentActivity: AgentActivityEntry[];
}

export interface SetupDraft {
  subject: string;
  syllabus: string;
  examDate: string;
  hoursPerDay: number;
}

export interface PersistedAppData {
  plan: StudyPlan | null;
  draft: SetupDraft;
}
