import { ArrowLeft, CheckCircle2, Loader2, RotateCcw, XCircle } from "lucide-react";
import { hasWaitingRevisionForTopic } from "../lib/planner";
import type { PendingAgentSuggestion, StudyPlan, StudyTopic } from "../types";
import { StatusLabel } from "./StatusLabel";

interface TopicScreenProps {
  plan: StudyPlan;
  topic: StudyTopic;
  pendingSuggestion: PendingAgentSuggestion | null;
  isLoadingContent: boolean;
  contentError: string | null;
  isLoadingRetake: boolean;
  retakeError: string | null;
  onBack: () => void;
  onRetryContent: () => void;
  onStartQuiz: () => void;
  onCancelQuiz: () => void;
  onSelectAnswer: (questionIndex: number, optionIndex: number) => void;
  onSubmitQuiz: () => void;
  onRetakeQuiz: () => void;
  onAcceptSuggestion: () => void;
  onDeclineSuggestion: () => void;
}

export function TopicScreen({
  plan,
  topic,
  pendingSuggestion,
  isLoadingContent,
  contentError,
  isLoadingRetake,
  retakeError,
  onBack,
  onRetryContent,
  onStartQuiz,
  onCancelQuiz,
  onSelectAnswer,
  onSubmitQuiz,
  onRetakeQuiz,
  onAcceptSuggestion,
  onDeclineSuggestion,
}: TopicScreenProps) {
  const activeQuiz = topic.activeQuiz;
  const allAnswered = activeQuiz ? activeQuiz.answers.every((a) => a !== null) : false;
  const waitingRevision = hasWaitingRevisionForTopic(plan, topic.id);

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6 lg:py-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-semibold text-[#1E3BD8] transition-colors hover:bg-[#EAE4D8]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to plan</span>
      </button>

      {/* Topic Header */}
      <header className="mt-3 rounded-xl border border-[#DDD7CC] bg-white p-5 sm:p-6">
        <h1 className="text-2xl font-bold leading-tight tracking-tight text-[#131313] [text-wrap:balance] sm:text-3xl">
          {topic.title}
        </h1>
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#524F49] tabular-nums">
          {topic.unit && (
            <>
              <span>{topic.unit}</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span>{topic.difficulty}</span>
          <span aria-hidden="true">·</span>
          <span>{topic.minutes} min</span>
          <span aria-hidden="true">·</span>
          <StatusLabel status={topic.status} />
        </div>
      </header>

      {/* Loading Topic Notes & Quiz */}
      {isLoadingContent && (
        <section
          aria-live="polite"
          className="mt-5 flex flex-col items-center justify-center rounded-xl border border-[#DDD7CC] bg-white px-5 py-12 text-center"
        >
          <Loader2 className="h-6 w-6 animate-spin text-[#1E3BD8]" aria-hidden="true" />
          <p className="mt-3 text-base font-semibold text-[#131313]">
            Writing your notes and quiz...
          </p>
          <p className="mt-1 text-sm text-[#524F49]">
            This is saved once it finishes, so reopening this topic is instant.
          </p>
        </section>
      )}

      {/* Error Loading Topic Content */}
      {!isLoadingContent && contentError && !topic.content && (
        <section
          role="alert"
          className="mt-5 rounded-xl border border-[#E5B8B8] bg-[#FDF2F2] p-5 text-sm text-[#991B1B]"
        >
          <p>{contentError}</p>
          <button
            type="button"
            onClick={onRetryContent}
            className="mt-4 min-h-[44px] rounded-lg border border-[#991B1B] bg-white px-5 py-2 text-sm font-semibold text-[#991B1B] transition-colors hover:bg-[#FEE2E2]"
          >
            Try again
          </button>
        </section>
      )}

      {/* Loaded Content */}
      {!isLoadingContent && topic.content && (
        <div className="mt-5 space-y-5">
          {/* Agent Suggestion Box */}
          {pendingSuggestion && (
            <section
              aria-label="Agent revision suggestion"
              className="rounded-xl border-2 border-[#1E3BD8] bg-white p-5 sm:p-6"
            >
              <h2 className="text-lg font-bold tracking-tight text-[#131313]">Agent suggestion</h2>
              <div className="mt-3 space-y-2 text-sm leading-relaxed text-[#131313]">
                <p>
                  <span className="font-semibold">Noticed:</span> {pendingSuggestion.noticedText}
                </p>
                <p>
                  <span className="font-semibold">Suggestion:</span> {pendingSuggestion.suggestionText}
                </p>
                <p>
                  <span className="font-semibold">Question:</span> {pendingSuggestion.questionText}
                </p>
              </div>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={onAcceptSuggestion}
                  className="min-h-[44px] rounded-lg bg-[#1E3BD8] px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#172FB0]"
                >
                  Yes, update my plan
                </button>
                <button
                  type="button"
                  onClick={onDeclineSuggestion}
                  className="min-h-[44px] rounded-lg border border-[#C9C2B6] bg-white px-5 py-2.5 text-sm font-semibold text-[#131313] whitespace-nowrap transition-colors hover:bg-[#F7F4EF]"
                >
                  No, keep my plan
                </button>
              </div>
            </section>
          )}

          {/* Notes Section */}
          <section className="rounded-xl border border-[#DDD7CC] bg-white p-5 sm:p-7">
            <h2 className="text-xl font-bold tracking-tight text-[#131313]">Short notes</h2>
            <p className="mt-3 max-w-[68ch] text-base leading-relaxed text-[#131313]">
              {topic.content.notes.summary}
            </p>

            <div className="mt-6 border-t border-[#EAE4D8] pt-5">
              <h3 className="text-base font-bold text-[#131313]">Key points</h3>
              <ul className="mt-3 space-y-2.5 pl-5 text-sm leading-relaxed text-[#131313] list-disc">
                {topic.content.notes.keyPoints.map((pt, idx) => (
                  <li key={idx}>{pt}</li>
                ))}
              </ul>
            </div>

            <div className="mt-6 border-t border-[#EAE4D8] pt-5">
              <h3 className="text-base font-bold text-[#131313]">Key terms</h3>
              <dl className="mt-3 divide-y divide-[#EAE4D8]">
                {topic.content.notes.keyTerms.map((item, idx) => (
                  <div key={idx} className="py-2.5 first:pt-0 last:pb-0 sm:grid sm:grid-cols-12 sm:gap-4">
                    <dt className="text-sm font-semibold text-[#131313] sm:col-span-4">{item.term}</dt>
                    <dd className="mt-0.5 text-sm leading-relaxed text-[#524F49] sm:col-span-8 sm:mt-0">
                      {item.meaning}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="mt-6 rounded-lg border border-[#DDD7CC] bg-[#F7F4EF] px-4 py-3.5">
              <h3 className="text-sm font-bold text-[#131313]">Exam tip</h3>
              <p className="mt-1 text-sm leading-relaxed text-[#131313]">
                {topic.content.notes.examTip}
              </p>
            </div>

            {/* Action Buttons when not actively taking quiz */}
            {!activeQuiz && (
              <div className="mt-6 flex flex-col gap-3 border-t border-[#EAE4D8] pt-5 sm:flex-row sm:items-center">
                {!topic.lastAttempt && (
                  <button
                    type="button"
                    disabled={isLoadingRetake}
                    onClick={onStartQuiz}
                    className="min-h-[48px] rounded-lg bg-[#1E3BD8] px-6 py-3 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#172FB0] disabled:opacity-60"
                  >
                    Start quiz
                  </button>
                )}

                {topic.lastAttempt && (topic.status === "Weak" || topic.status === "Okay") && (
                  <button
                    type="button"
                    disabled={isLoadingRetake}
                    onClick={onRetakeQuiz}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#1E3BD8] px-6 py-3 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#172FB0] disabled:cursor-not-allowed disabled:opacity-75"
                  >
                    {isLoadingRetake ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>{isLoadingRetake ? "Writing 5 new quiz questions..." : "Retake quiz"}</span>
                  </button>
                )}

                {topic.lastAttempt && topic.status === "Strong" && (
                  <button
                    type="button"
                    disabled={isLoadingRetake}
                    onClick={onRetakeQuiz}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-[#C9C2B6] bg-white px-5 py-3 text-sm font-semibold text-[#131313] whitespace-nowrap transition-colors hover:bg-[#F7F4EF] disabled:opacity-60"
                  >
                    {isLoadingRetake ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>{isLoadingRetake ? "Writing 5 new quiz questions..." : "Retake quiz"}</span>
                  </button>
                )}
              </div>
            )}

            {retakeError && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-[#E5B8B8] bg-[#FDF2F2] px-4 py-3 text-sm text-[#991B1B]"
              >
                <p>{retakeError}</p>
                <button
                  type="button"
                  disabled={isLoadingRetake}
                  onClick={onRetakeQuiz}
                  className="mt-3 min-h-[40px] rounded-md border border-[#991B1B] bg-white px-4 py-2 text-sm font-semibold text-[#991B1B] transition-colors hover:bg-[#FEE2E2] disabled:opacity-60"
                >
                  Try again
                </button>
              </div>
            )}
          </section>

          {/* Loading Retake Banner */}
          {isLoadingRetake && (
            <section
              aria-live="polite"
              className="flex items-center gap-3 rounded-xl border border-[#DDD7CC] bg-white px-5 py-4 text-sm font-semibold text-[#131313]"
            >
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#1E3BD8]" aria-hidden="true" />
              <span>Writing 5 new quiz questions...</span>
            </section>
          )}

          {/* Active 5-Question Quiz */}
          {activeQuiz && !isLoadingRetake && (
            <section className="rounded-xl border border-[#DDD7CC] bg-white p-5 sm:p-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-xl font-bold tracking-tight text-[#131313]">
                  {activeQuiz.isRetake ? "Retake quiz (5 new questions)" : "Topic quiz (5 questions)"}
                </h2>
                <span className="text-sm text-[#524F49] tabular-nums">
                  {activeQuiz.answers.filter((a) => a !== null).length} of 5 answered
                </span>
              </div>

              <div className="mt-6 space-y-7">
                {activeQuiz.questions.map((q, qIdx) => (
                  <fieldset key={qIdx} className="border-t border-[#EAE4D8] pt-5 first:border-t-0 first:pt-0">
                    <legend className="text-base font-semibold leading-snug text-[#131313]">
                      {qIdx + 1}. {q.question}
                    </legend>
                    <div className="mt-3 space-y-2">
                      {q.options.map((opt, oIdx) => {
                        const checked = activeQuiz.answers[qIdx] === oIdx;
                        return (
                          <label
                            key={oIdx}
                            className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm leading-snug transition-colors ${
                              checked
                                ? "border-[#1E3BD8] bg-[#EFF2FD] text-[#131313] font-medium"
                                : "border-[#DDD7CC] bg-white text-[#131313] hover:bg-[#F7F4EF]"
                            }`}
                          >
                            <input
                              type="radio"
                              name={`question-${qIdx}`}
                              checked={checked}
                              onChange={() => onSelectAnswer(qIdx, oIdx)}
                              className="h-4 w-4 shrink-0 accent-[#1E3BD8]"
                            />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                ))}
              </div>

              <div className="mt-7 flex flex-col gap-3 border-t border-[#EAE4D8] pt-5 sm:flex-row sm:items-center">
                <button
                  type="button"
                  disabled={!allAnswered}
                  onClick={onSubmitQuiz}
                  className="min-h-[48px] rounded-lg bg-[#1E3BD8] px-6 py-3 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#172FB0] disabled:cursor-not-allowed disabled:bg-[#B8B4AC] disabled:text-white"
                >
                  Submit
                </button>
                <button
                  type="button"
                  onClick={onCancelQuiz}
                  className="min-h-[48px] rounded-lg border border-[#C9C2B6] bg-white px-5 py-3 text-sm font-semibold text-[#131313] whitespace-nowrap transition-colors hover:bg-[#F7F4EF]"
                >
                  Cancel
                </button>
              </div>
            </section>
          )}

          {/* Latest Quiz Results */}
          {!activeQuiz && topic.lastAttempt && (
            <section className="rounded-xl border border-[#DDD7CC] bg-white p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold tracking-tight text-[#131313] tabular-nums">
                  Quiz result: {topic.lastAttempt.score} out of {topic.lastAttempt.total}
                </h2>
                <StatusLabel status={topic.status} />
              </div>

              {topic.lastAttempt.score >= 3 ? (
                <p className="mt-2 text-sm font-medium text-[#15803D]">
                  Good. This topic is on track.
                </p>
              ) : waitingRevision && !pendingSuggestion ? (
                <p className="mt-2 text-sm text-[#524F49]">
                  A 30-minute revision for this topic is already waiting in your plan.
                </p>
              ) : null}

              <ol className="mt-5 divide-y divide-[#EAE4D8] border-t border-[#EAE4D8]">
                {topic.lastAttempt.questions.map((q, idx) => {
                  const chosenIdx = topic.lastAttempt!.answers[idx];
                  const isCorrect = chosenIdx === q.correctIndex;
                  const userAnswer = chosenIdx >= 0 ? q.options[chosenIdx] : "No answer";
                  const correctAnswer = q.options[q.correctIndex];
                  return (
                    <li key={idx} className="py-4 last:pb-0">
                      <div className="flex items-start gap-2.5">
                        {isCorrect ? (
                          <CheckCircle2
                            className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D]"
                            aria-hidden="true"
                          />
                        ) : (
                          <XCircle
                            className="mt-0.5 h-5 w-5 shrink-0 text-[#B91C1C]"
                            aria-hidden="true"
                          />
                        )}
                        <div className="min-w-0 flex-1 text-sm">
                          <p className="font-semibold text-[#131313]">
                            {idx + 1}. {q.question}
                          </p>
                          <p className="mt-1.5 text-[#131313]">
                            <span className="font-semibold">Your answer:</span>{" "}
                            <span className={isCorrect ? "text-[#15803D]" : "text-[#B91C1C]"}>
                              {userAnswer}
                            </span>
                          </p>
                          {!isCorrect && (
                            <p className="mt-1 text-[#131313]">
                              <span className="font-semibold">Correct answer:</span>{" "}
                              <span className="text-[#15803D]">{correctAnswer}</span>
                            </p>
                          )}
                          <p className="mt-1.5 leading-relaxed text-[#524F49]">
                            {q.explanation}
                          </p>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}
        </div>
      )}
    </main>
  );
}
