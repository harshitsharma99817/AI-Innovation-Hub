import { useState } from "react";
import { CheckCircle2, Clock, RotateCcw } from "lucide-react";
import {
  diffLocalDays,
  formatDisplayDate,
  formatMinutes,
  formatShortLocalTime,
  getLocalToday,
} from "../lib/dates";
import {
  countDoneTopics,
  getDayPlannedMinutes,
  getRevisionDayTopics,
} from "../lib/planner";
import type { StudyPlan, StudyTopic } from "../types";
import { StatusLabel } from "./StatusLabel";

interface PlanScreenProps {
  plan: StudyPlan;
  onStudyTopic: (topicId: string) => void;
  onRetakeFromRevision: (topicId: string) => void;
  onStartOverConfirm: () => void;
  loadingTopicId: string | null;
  retakingTopicId: string | null;
}

export function PlanScreen({
  plan,
  onStudyTopic,
  onRetakeFromRevision,
  onStartOverConfirm,
  loadingTopicId,
  retakingTopicId,
}: PlanScreenProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const today = getLocalToday();
  const daysLeft = diffLocalDays(today, plan.examDate);
  const doneCount = countDoneTopics(plan);
  const totalCount = plan.topics.length;
  const progressPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const topicMap = new Map<string, StudyTopic>(plan.topics.map((t) => [t.id, t]));
  const revisionTopics = getRevisionDayTopics(plan);
  const pendingList = Object.values(plan.pendingSuggestions);

  const daysLeftText =
    daysLeft > 1
      ? `${daysLeft} days left`
      : daysLeft === 1
        ? "1 day left"
        : daysLeft === 0
          ? "Exam is today"
          : "Exam date passed";

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:py-10">
      {/* Top Plan Summary */}
      <section className="rounded-xl border border-[#DDD7CC] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold leading-tight tracking-tight text-[#131313] [text-wrap:balance] sm:text-3xl">
              {plan.subject}
            </h1>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#524F49] tabular-nums">
              <span className="font-semibold text-[#131313]">{daysLeftText}</span>
              <span aria-hidden="true">·</span>
              <span>Exam on {formatDisplayDate(plan.examDate)}</span>
              <span aria-hidden="true">·</span>
              <span>
                {plan.hoursPerDay} {plan.hoursPerDay === 1 ? "hr" : "hrs"}/day
              </span>
            </p>
          </div>

          <div className="shrink-0">
            {!confirmingDelete ? (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="min-h-[44px] rounded-lg border border-[#C9C2B6] bg-white px-4 py-2 text-sm font-semibold text-[#131313] whitespace-nowrap transition-colors hover:bg-[#F7F4EF]"
              >
                Start over
              </button>
            ) : (
              <div
                role="alertdialog"
                aria-labelledby="delete-plan-label"
                className="flex flex-col gap-2 rounded-lg border border-[#E5B8B8] bg-[#FDF2F2] p-3 sm:flex-row sm:items-center"
              >
                <span id="delete-plan-label" className="text-sm font-semibold text-[#991B1B] whitespace-nowrap">
                  Delete this plan?
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onStartOverConfirm}
                    className="min-h-[40px] rounded-md bg-[#B91C1C] px-3.5 py-1.5 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#991B1B]"
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    className="min-h-[40px] rounded-md border border-[#C9C2B6] bg-white px-3.5 py-1.5 text-sm font-semibold text-[#131313] whitespace-nowrap transition-colors hover:bg-[#F7F4EF]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mt-6">
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span className="font-semibold text-[#131313] tabular-nums">
              {doneCount} of {totalCount} topics done
            </span>
            <span className="text-[#524F49] tabular-nums">{progressPct}%</span>
          </div>
          <div
            className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#EAE4D8]"
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${doneCount} of ${totalCount} topics done`}
          >
            <div
              className="h-full w-full origin-left rounded-full bg-[#1E3BD8] transition-transform duration-200"
              style={{ transform: `scaleX(${progressPct / 100})` }}
            />
          </div>
          <p className="mt-2 text-xs text-[#524F49]">
            A topic counts as done when its status is Okay or Strong.
          </p>
        </div>

        {plan.timeIsShort && (
          <div
            role="note"
            className="mt-5 rounded-lg border border-[#E6CFA3] bg-[#FDF7EC] px-4 py-3 text-sm leading-relaxed text-[#7C4A03]"
          >
            Your time is short for this syllabus, so each topic gets less time. Add more hours if you can.
          </div>
        )}
      </section>

      {pendingList.length > 0 && (
        <section
          aria-label="Waiting agent suggestions"
          className="mt-5 rounded-xl border border-[#1E3BD8] bg-white p-4 sm:p-5"
        >
          <p className="text-sm font-semibold text-[#131313]">
            {pendingList.length === 1
              ? "You have 1 waiting suggestion from the agent."
              : `You have ${pendingList.length} waiting suggestions from the agent.`}
          </p>
          <div className="mt-3 space-y-2">
            {pendingList.map((sug) => (
              <div
                key={sug.id}
                className="flex flex-col gap-2 border-t border-[#E6E1D7] pt-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="text-sm text-[#524F49]">{sug.suggestionText}</p>
                <button
                  type="button"
                  onClick={() => onStudyTopic(sug.topicId)}
                  className="min-h-[40px] shrink-0 rounded-lg bg-[#1E3BD8] px-4 py-2 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#172FB0]"
                >
                  Review suggestion
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Main Content Grid */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Day-by-Day Cards */}
        <section aria-label="Daily study plan" className="space-y-4 lg:col-span-8">
          {plan.days.map((day) => {
            const isToday = day.date === today;
            const isRevisionDay = day.type === "revision";
            const dayTopics = day.topicIds
              .map((id) => topicMap.get(id))
              .filter((t): t is StudyTopic => Boolean(t));
            const dayRevisions = plan.agentRevisions.filter((r) => r.date === day.date);
            const totalMinutes = getDayPlannedMinutes(plan, day.date);

            return (
              <article
                key={day.date}
                className={`overflow-hidden rounded-xl bg-white ${
                  isToday ? "border-2 border-[#1E3BD8]" : "border border-[#DDD7CC]"
                }`}
              >
                <div
                  className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3.5 sm:px-5 ${
                    isToday
                      ? "bg-[#1E3BD8] text-white"
                      : isRevisionDay
                        ? "border-b border-[#DDD7CC] bg-[#F7F4EF] text-[#131313]"
                        : "border-b border-[#DDD7CC] bg-white text-[#131313]"
                  }`}
                >
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <h2 className="text-lg font-bold tracking-tight">
                      {formatDisplayDate(day.date)}
                    </h2>
                    {isToday && (
                      <span className="text-xs font-semibold tracking-wide text-white/90">
                        Today
                      </span>
                    )}
                    {isRevisionDay && (
                      <span className={`text-xs font-semibold ${isToday ? "text-white/90" : "text-[#524F49]"}`}>
                        Revision day
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-sm font-medium tabular-nums ${
                      isToday ? "text-white/95" : "text-[#524F49]"
                    }`}
                  >
                    {isRevisionDay && dayRevisions.length === 0
                      ? "Flexible revision"
                      : formatMinutes(totalMinutes)}
                  </span>
                </div>

                <div className="divide-y divide-[#EAE4D8] px-4 sm:px-5">
                  {isRevisionDay ? (
                    <>
                      {dayRevisions.map((rev) => {
                        const isWaiting = rev.status === "waiting";
                        const isBusy = retakingTopicId === rev.topicId;
                        return (
                          <div
                            key={rev.id}
                            className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0">
                              <p className="text-base font-semibold text-[#131313]">
                                {rev.topicTitle}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#524F49] tabular-nums">
                                <span className="font-semibold text-[#1E3BD8]">Added by agent</span>
                                <span aria-hidden="true">·</span>
                                <span>{rev.minutes} min</span>
                                <span aria-hidden="true">·</span>
                                {isWaiting ? (
                                  <span className="inline-flex items-center gap-1 font-medium text-[#B45309]">
                                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                    Waiting
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 font-medium text-[#15803D]">
                                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    Done
                                  </span>
                                )}
                              </div>
                            </div>
                            {isWaiting && (
                              <button
                                type="button"
                                disabled={isBusy || loadingTopicId !== null || retakingTopicId !== null}
                                onClick={() => onRetakeFromRevision(rev.topicId)}
                                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#1E3BD8] bg-white px-4 py-2 text-sm font-semibold text-[#1E3BD8] whitespace-nowrap transition-colors hover:bg-[#EFF2FD] disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                                <span>{isBusy ? "Loading..." : "Retake quiz"}</span>
                              </button>
                            )}
                          </div>
                        );
                      })}

                      <div className="py-4">
                        <p className="text-sm text-[#524F49]">
                          No new topics today. Weak and Not started topics are listed first, followed by Okay topics.
                        </p>
                        {revisionTopics.length === 0 ? (
                          <p className="mt-3 text-sm font-medium text-[#15803D]">
                            All topics are Strong. Do a quick final skim of key terms and exam tips.
                          </p>
                        ) : (
                          <ul className="mt-3 divide-y divide-[#EAE4D8] border-t border-[#EAE4D8]">
                            {revisionTopics.map((topic) => (
                              <li
                                key={topic.id}
                                className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                              >
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-[#131313]">
                                    {topic.title}
                                  </p>
                                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#524F49]">
                                    {topic.unit && (
                                      <>
                                        <span>{topic.unit}</span>
                                        <span aria-hidden="true">·</span>
                                      </>
                                    )}
                                    <span>{topic.difficulty}</span>
                                    <span aria-hidden="true">·</span>
                                    <StatusLabel status={topic.status} />
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  disabled={loadingTopicId !== null || retakingTopicId !== null}
                                  onClick={() => onStudyTopic(topic.id)}
                                  className="min-h-[40px] shrink-0 rounded-lg border border-[#C9C2B6] bg-white px-4 py-2 text-sm font-semibold text-[#131313] whitespace-nowrap transition-colors hover:bg-[#F7F4EF] disabled:opacity-60"
                                >
                                  {loadingTopicId === topic.id ? "Opening..." : "Study"}
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </>
                  ) : dayTopics.length === 0 && dayRevisions.length === 0 ? (
                    <div className="py-5 text-sm text-[#524F49]">
                      Light day. Revise or rest.
                    </div>
                  ) : (
                    <>
                      {dayTopics.map((topic) => (
                        <div
                          key={topic.id}
                          className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <p className="text-base font-semibold text-[#131313]">
                              {topic.title}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#524F49] tabular-nums">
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
                          </div>
                          <button
                            type="button"
                            disabled={loadingTopicId !== null || retakingTopicId !== null}
                            onClick={() => onStudyTopic(topic.id)}
                            className="min-h-[44px] shrink-0 rounded-lg bg-[#1E3BD8] px-5 py-2 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#172FB0] disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {loadingTopicId === topic.id ? "Opening..." : "Study"}
                          </button>
                        </div>
                      ))}

                      {dayRevisions.map((rev) => {
                        const isWaiting = rev.status === "waiting";
                        const isBusy = retakingTopicId === rev.topicId;
                        return (
                          <div
                            key={rev.id}
                            className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0">
                              <p className="text-base font-semibold text-[#131313]">
                                {rev.topicTitle}
                              </p>
                              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#524F49] tabular-nums">
                                <span className="font-semibold text-[#1E3BD8]">Added by agent</span>
                                <span aria-hidden="true">·</span>
                                <span>{rev.minutes} min</span>
                                <span aria-hidden="true">·</span>
                                {isWaiting ? (
                                  <span className="inline-flex items-center gap-1 font-medium text-[#B45309]">
                                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                    Waiting
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 font-medium text-[#15803D]">
                                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    Done
                                  </span>
                                )}
                              </div>
                            </div>
                            {isWaiting && (
                              <button
                                type="button"
                                disabled={isBusy || loadingTopicId !== null || retakingTopicId !== null}
                                onClick={() => onRetakeFromRevision(rev.topicId)}
                                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#1E3BD8] bg-white px-4 py-2 text-sm font-semibold text-[#1E3BD8] whitespace-nowrap transition-colors hover:bg-[#EFF2FD] disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                                <span>{isBusy ? "Loading..." : "Retake quiz"}</span>
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </section>

        {/* Agent Activity Sidebar */}
        <aside className="rounded-xl border border-[#DDD7CC] bg-white p-5 lg:sticky lg:top-6 lg:col-span-4">
          <h2 className="text-lg font-bold tracking-tight text-[#131313]">Agent activity</h2>
          {plan.agentActivity.length === 0 ? (
            <p className="mt-3 text-sm leading-relaxed text-[#524F49]">
              When a quiz score is 2 or less, the agent suggests a revision slot here and records your choice.
            </p>
          ) : (
            <ol className="mt-4 divide-y divide-[#EAE4D8]">
              {plan.agentActivity.map((entry) => (
                <li key={entry.id} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                    <span
                      className={`font-semibold ${
                        entry.choice === "Accepted" ? "text-[#15803D]" : "text-[#524F49]"
                      }`}
                    >
                      {entry.choice === "Accepted" ? "Accepted" : "Declined"}
                    </span>
                    <span className="text-[#524F49] tabular-nums">
                      {formatShortLocalTime(entry.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm leading-snug text-[#131313]">
                    <span className="font-semibold">Noticed:</span> {entry.noticed}
                  </p>
                  <p className="mt-1 text-sm leading-snug text-[#524F49]">
                    <span className="font-semibold text-[#131313]">Suggested:</span> {entry.suggestion}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </aside>
      </div>
    </main>
  );
}
