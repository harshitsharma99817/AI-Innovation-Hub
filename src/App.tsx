import { useEffect, useState } from "react";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { Footer } from "./components/Footer";
import { PlanScreen } from "./components/PlanScreen";
import { SetupScreen } from "./components/SetupScreen";
import { TopicScreen } from "./components/TopicScreen";
import {
  fetchRetakeQuizApi,
  fetchTopicContentApi,
  parseSyllabusApi,
} from "./lib/api";
import {
  acceptAgentSuggestion,
  buildStudyPlan,
  createAgentSuggestion,
  declineAgentSuggestion,
  scoreQuizAttempt,
  shuffleQuizOptions,
} from "./lib/planner";
import { clearPlanData, loadAppData, saveAppData } from "./lib/storage";
import type { PersistedAppData, SetupDraft, StudyPlan } from "./types";

const NOT_SYLLABUS_MESSAGE =
  "This does not look like a syllabus. Please paste the topics or units of one subject.";

function ExamPlannerApp() {
  const [appData, setAppData] = useState<PersistedAppData>(() => loadAppData());
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);

  const [isParsingSyllabus, setIsParsingSyllabus] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);

  const [loadingTopicId, setLoadingTopicId] = useState<string | null>(null);
  const [topicContentError, setTopicContentError] = useState<string | null>(null);

  const [retakingTopicId, setRetakingTopicId] = useState<string | null>(null);
  const [retakeError, setRetakeError] = useState<string | null>(null);

  useEffect(() => {
    saveAppData(appData);
  }, [appData]);

  const plan = appData.plan;
  const activeTopic =
    plan && selectedTopicId
      ? plan.topics.find((t) => t.id === selectedTopicId) ?? null
      : null;

  function updateDraft(nextDraft: SetupDraft) {
    setAppData((prev) => ({ ...prev, draft: nextDraft }));
  }

  function updatePlan(updater: (prev: StudyPlan) => StudyPlan) {
    setAppData((prev) => {
      if (!prev.plan) return prev;
      return { ...prev, plan: updater(prev.plan) };
    });
  }

  async function handleMakePlan(draft: SetupDraft) {
    if (isParsingSyllabus) return;
    setIsParsingSyllabus(true);
    setSetupError(null);
    updateDraft(draft);

    try {
      const parsed = await parseSyllabusApi(draft.subject, draft.syllabus);
      if (!parsed.isSyllabus) {
        setSetupError(NOT_SYLLABUS_MESSAGE);
        return;
      }

      const newPlan = buildStudyPlan({
        subject: draft.subject,
        syllabus: draft.syllabus,
        examDate: draft.examDate,
        hoursPerDay: draft.hoursPerDay,
        parsedTopics: parsed.topics,
      });

      setAppData({
        plan: newPlan,
        draft,
      });
      setSelectedTopicId(null);
      window.scrollTo({ top: 0, behavior: "auto" });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Could not read your syllabus right now. Please try again.";
      setSetupError(message);
    } finally {
      setIsParsingSyllabus(false);
    }
  }

  async function loadTopicContent(topicId: string) {
    if (!plan || loadingTopicId) return;
    const topic = plan.topics.find((t) => t.id === topicId);
    if (!topic) return;

    setSelectedTopicId(topicId);
    setTopicContentError(null);
    setRetakeError(null);
    window.scrollTo({ top: 0, behavior: "auto" });

    if (topic.content) {
      return;
    }

    setLoadingTopicId(topicId);
    try {
      const content = await fetchTopicContentApi({
        subject: plan.subject,
        topicTitle: topic.title,
        unit: topic.unit,
        difficulty: topic.difficulty,
      });

      updatePlan((prev) => ({
        ...prev,
        topics: prev.topics.map((t) =>
          t.id === topicId
            ? {
                ...t,
                content: {
                  notes: content.notes,
                  initialQuiz: content.quiz,
                },
              }
            : t,
        ),
      }));
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Could not write notes for this topic. Please try again.";
      setTopicContentError(message);
    } finally {
      setLoadingTopicId(null);
    }
  }

  function handleStartQuiz(topicId: string) {
    updatePlan((prev) => ({
      ...prev,
      topics: prev.topics.map((t) => {
        if (t.id !== topicId || !t.content) return t;
        return {
          ...t,
          activeQuiz: {
            questions: shuffleQuizOptions(t.content.initialQuiz),
            answers: t.content.initialQuiz.map(() => null),
            isRetake: false,
          },
        };
      }),
    }));
  }

  function handleCancelQuiz(topicId: string) {
    updatePlan((prev) => ({
      ...prev,
      topics: prev.topics.map((t) =>
        t.id === topicId ? { ...t, activeQuiz: undefined } : t,
      ),
    }));
  }

  function handleSelectAnswer(topicId: string, questionIndex: number, optionIndex: number) {
    updatePlan((prev) => ({
      ...prev,
      topics: prev.topics.map((t) => {
        if (t.id !== topicId || !t.activeQuiz) return t;
        const nextAnswers = [...t.activeQuiz.answers];
        nextAnswers[questionIndex] = optionIndex;
        return {
          ...t,
          activeQuiz: {
            ...t.activeQuiz,
            answers: nextAnswers,
          },
        };
      }),
    }));
  }

  function handleSubmitQuiz(topicId: string) {
    updatePlan((prev) => {
      const targetTopic = prev.topics.find((t) => t.id === topicId);
      if (!targetTopic || !targetTopic.activeQuiz) return prev;
      if (targetTopic.activeQuiz.answers.some((a) => a === null)) return prev;

      const numericAnswers = targetTopic.activeQuiz.answers as number[];
      const { score, total, missedConcepts, newStatus } = scoreQuizAttempt(
        targetTopic.activeQuiz.questions,
        numericAnswers,
      );

      const attempt = {
        score,
        total,
        questions: targetTopic.activeQuiz.questions,
        answers: numericAnswers,
        missedConcepts,
        completedAt: new Date().toISOString(),
        isRetake: targetTopic.activeQuiz.isRetake,
      };

      const updatedTopics = prev.topics.map((t) =>
        t.id === topicId
          ? {
              ...t,
              status: newStatus,
              lastAttempt: attempt,
              activeQuiz: undefined,
            }
          : t,
      );

      const updatedRevisions =
        score >= 3
          ? prev.agentRevisions.map((r) =>
              r.topicId === topicId && r.status === "waiting"
                ? { ...r, status: "done" as const }
                : r,
            )
          : prev.agentRevisions;

      const nextPending = { ...prev.pendingSuggestions };
      if (score >= 3) {
        delete nextPending[topicId];
      } else {
        const suggestion = createAgentSuggestion({
          plan: { ...prev, topics: updatedTopics, agentRevisions: updatedRevisions },
          topic: targetTopic,
          score,
          total,
          missedConcepts,
        });
        if (suggestion) {
          nextPending[topicId] = suggestion;
        }
      }

      return {
        ...prev,
        topics: updatedTopics,
        agentRevisions: updatedRevisions,
        pendingSuggestions: nextPending,
      };
    });
  }

  async function handleRetakeQuiz(topicId: string) {
    if (!plan || retakingTopicId || loadingTopicId) return;
    const topic = plan.topics.find((t) => t.id === topicId);
    if (!topic) return;

    setSelectedTopicId(topicId);
    setRetakeError(null);
    setTopicContentError(null);
    setRetakingTopicId(topicId);
    window.scrollTo({ top: 0, behavior: "auto" });

    try {
      // Ensure cached notes exist if user opens a topic via retake without cached notes (defensive)
      if (!topic.content) {
        const content = await fetchTopicContentApi({
          subject: plan.subject,
          topicTitle: topic.title,
          unit: topic.unit,
          difficulty: topic.difficulty,
        });
        updatePlan((prev) => ({
          ...prev,
          topics: prev.topics.map((t) =>
            t.id === topicId
              ? {
                  ...t,
                  content: {
                    notes: content.notes,
                    initialQuiz: content.quiz,
                  },
                }
              : t,
          ),
        }));
      }

      const waitingRevision = plan.agentRevisions.find(
        (r) => r.topicId === topicId && r.status === "waiting",
      );
      const missedConcepts =
        topic.lastAttempt?.missedConcepts.length
          ? topic.lastAttempt.missedConcepts
          : waitingRevision?.missedConcepts ?? [];

      const retakeData = await fetchRetakeQuizApi({
        subject: plan.subject,
        topicTitle: topic.title,
        unit: topic.unit,
        difficulty: topic.difficulty,
        missedConcepts,
      });

      const shuffled = shuffleQuizOptions(retakeData.quiz);
      updatePlan((prev) => ({
        ...prev,
        topics: prev.topics.map((t) =>
          t.id === topicId
            ? {
                ...t,
                activeQuiz: {
                  questions: shuffled,
                  answers: shuffled.map(() => null),
                  isRetake: true,
                },
              }
            : t,
        ),
      }));
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Could not write new quiz questions right now. Please try again.";
      setRetakeError(message);
    } finally {
      setRetakingTopicId(null);
    }
  }

  function handleAcceptSuggestion(topicId: string) {
    updatePlan((prev) => {
      const suggestion = prev.pendingSuggestions[topicId];
      if (!suggestion) return prev;
      return acceptAgentSuggestion(prev, suggestion);
    });
  }

  function handleDeclineSuggestion(topicId: string) {
    updatePlan((prev) => {
      const suggestion = prev.pendingSuggestions[topicId];
      if (!suggestion) return prev;
      return declineAgentSuggestion(prev, suggestion);
    });
  }

  function handleStartOverConfirm() {
    const cleared = clearPlanData(appData.draft);
    setAppData(cleared);
    setSelectedTopicId(null);
    setSetupError(null);
    setTopicContentError(null);
    setRetakeError(null);
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F2EEE6] text-[#131313]">
      <header className="border-b border-[#DDD7CC] bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => {
              if (plan) {
                setSelectedTopicId(null);
                window.scrollTo({ top: 0, behavior: "auto" });
              }
            }}
            className="font-display shrink-0 text-left text-lg font-bold tracking-tight text-[#131313] whitespace-nowrap"
          >
            Exam Planner Agent
          </button>
        </div>
      </header>

      {!plan && (
        <SetupScreen
          draft={appData.draft}
          onDraftChange={updateDraft}
          onSubmit={handleMakePlan}
          isLoading={isParsingSyllabus}
          errorMessage={setupError}
          onClearError={() => setSetupError(null)}
        />
      )}

      {plan && !activeTopic && (
        <PlanScreen
          plan={plan}
          onStudyTopic={(id) => void loadTopicContent(id)}
          onRetakeFromRevision={(id) => void handleRetakeQuiz(id)}
          onStartOverConfirm={handleStartOverConfirm}
          loadingTopicId={loadingTopicId}
          retakingTopicId={retakingTopicId}
        />
      )}

      {plan && activeTopic && (
        <TopicScreen
          plan={plan}
          topic={activeTopic}
          pendingSuggestion={plan.pendingSuggestions[activeTopic.id] ?? null}
          isLoadingContent={loadingTopicId === activeTopic.id}
          contentError={topicContentError}
          isLoadingRetake={retakingTopicId === activeTopic.id}
          retakeError={retakeError}
          onBack={() => {
            setSelectedTopicId(null);
            setTopicContentError(null);
            setRetakeError(null);
            window.scrollTo({ top: 0, behavior: "auto" });
          }}
          onRetryContent={() => void loadTopicContent(activeTopic.id)}
          onStartQuiz={() => handleStartQuiz(activeTopic.id)}
          onCancelQuiz={() => handleCancelQuiz(activeTopic.id)}
          onSelectAnswer={(qIdx, oIdx) => handleSelectAnswer(activeTopic.id, qIdx, oIdx)}
          onSubmitQuiz={() => handleSubmitQuiz(activeTopic.id)}
          onRetakeQuiz={() => void handleRetakeQuiz(activeTopic.id)}
          onAcceptSuggestion={() => handleAcceptSuggestion(activeTopic.id)}
          onDeclineSuggestion={() => handleDeclineSuggestion(activeTopic.id)}
        />
      )}

      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ExamPlannerApp />
    </ErrorBoundary>
  );
}
