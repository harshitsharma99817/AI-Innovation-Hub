import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { addLocalDays, diffLocalDays, formatDisplayDate, getLocalToday } from "../lib/dates";
import { SAMPLE_HOURS_PER_DAY, SAMPLE_SUBJECT, SAMPLE_SYLLABUS } from "../lib/planner";
import type { SetupDraft } from "../types";

interface SetupScreenProps {
  draft: SetupDraft;
  onDraftChange: (next: SetupDraft) => void;
  onSubmit: (draft: SetupDraft) => Promise<void>;
  isLoading: boolean;
  errorMessage: string | null;
  onClearError: () => void;
}

export function SetupScreen({
  draft,
  onDraftChange,
  onSubmit,
  isLoading,
  errorMessage,
  onClearError,
}: SetupScreenProps) {
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const today = useMemo(() => getLocalToday(), []);
  const minDate = useMemo(() => addLocalDays(today, 1), [today]);
  const maxDate = useMemo(() => addLocalDays(today, 90), [today]);

  const daysUntilExam = draft.examDate ? diffLocalDays(today, draft.examDate) : 0;

  function updateField<K extends keyof SetupDraft>(key: K, value: SetupDraft[K]) {
    onDraftChange({ ...draft, [key]: value });
    if (validationErrors.length > 0) setValidationErrors([]);
    if (errorMessage) onClearError();
  }

  function handleTrySample() {
    onDraftChange({
      subject: SAMPLE_SUBJECT,
      syllabus: SAMPLE_SYLLABUS,
      examDate: addLocalDays(getLocalToday(), 10),
      hoursPerDay: SAMPLE_HOURS_PER_DAY,
    });
    setValidationErrors([]);
    onClearError();
  }

  function validateForm(): string[] {
    const errors: string[] = [];
    const currentToday = getLocalToday();
    const minExam = addLocalDays(currentToday, 1);
    const maxExam = addLocalDays(currentToday, 90);

    if (!draft.subject.trim()) {
      errors.push("Enter a subject name.");
    }
    const len = draft.syllabus.trim().length;
    if (len < 40) {
      errors.push("Paste at least 40 characters of your syllabus.");
    } else if (len > 8000) {
      errors.push("Syllabus must be 8,000 characters or fewer.");
    }
    if (!draft.examDate) {
      errors.push("Choose your exam date.");
    } else if (draft.examDate < minExam || draft.examDate > maxExam) {
      errors.push(`Choose an exam date between ${formatDisplayDate(minExam)} and ${formatDisplayDate(maxExam)}.`);
    }
    if (!Number.isInteger(draft.hoursPerDay) || draft.hoursPerDay < 1 || draft.hoursPerDay > 8) {
      errors.push("Study hours per day must be between 1 and 8.");
    }
    return errors;
  }

  async function handleFormSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isLoading) return;
    const errors = validateForm();
    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }
    setValidationErrors([]);
    await onSubmit({
      ...draft,
      subject: draft.subject.trim(),
      syllabus: draft.syllabus.trim(),
    });
  }

  const charCount = draft.syllabus.length;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:py-12">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-12">
        <section className="lg:col-span-5">
          <h1 className="max-w-md text-3xl font-bold leading-tight tracking-tight text-[#131313] [text-wrap:balance] sm:text-4xl">
            Plan your exam one calm day at a time.
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-[#524F49]">
            Paste your subject syllabus and choose your exam date. Get a realistic daily schedule, simple study notes, and a short quiz for every topic.
          </p>

          <dl className="mt-8 space-y-4 border-t border-[#DDD7CC] pt-6 text-sm">
            <div>
              <dt className="font-semibold text-[#131313]">Clear daily schedule</dt>
              <dd className="mt-1 text-[#524F49]">
                Spreads topics in syllabus order and saves the last day or two for revision.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-[#131313]">Notes and 5-question quizzes</dt>
              <dd className="mt-1 text-[#524F49]">
                Written in simple English for undergraduate exams and saved inside your browser.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-[#131313]">You stay in control</dt>
              <dd className="mt-1 text-[#524F49]">
                When a quiz score is low, the agent suggests a revision slot and updates your plan only after you say yes.
              </dd>
            </div>
          </dl>
        </section>

        <section className="lg:col-span-7">
          <form
            onSubmit={handleFormSubmit}
            noValidate
            className="rounded-xl border border-[#DDD7CC] bg-white p-5 sm:p-8"
          >
            <h2 className="text-xl font-bold tracking-tight text-[#131313]">Set up your study plan</h2>

            <div className="mt-6 space-y-5">
              <div>
                <label htmlFor="subject-input" className="block text-sm font-semibold text-[#131313]">
                  Subject name
                </label>
                <input
                  id="subject-input"
                  type="text"
                  required
                  value={draft.subject}
                  onChange={(e) => updateField("subject", e.target.value)}
                  placeholder="e.g. Operating Systems"
                  maxLength={120}
                  disabled={isLoading}
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#C9C2B6] bg-white px-3.5 py-2.5 text-base text-[#131313] placeholder:text-[#78736A] disabled:bg-[#F7F4EF] disabled:text-[#524F49]"
                />
              </div>

              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <label htmlFor="syllabus-input" className="block text-sm font-semibold text-[#131313]">
                    Syllabus
                  </label>
                  <span className="text-xs text-[#524F49] tabular-nums">
                    {charCount} / 8000
                  </span>
                </div>
                <textarea
                  id="syllabus-input"
                  required
                  rows={7}
                  value={draft.syllabus}
                  onChange={(e) => updateField("syllabus", e.target.value)}
                  placeholder="Paste units or topics of one subject..."
                  maxLength={8000}
                  disabled={isLoading}
                  className="mt-1.5 w-full resize-y rounded-lg border border-[#C9C2B6] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#131313] placeholder:text-[#78736A] disabled:bg-[#F7F4EF] disabled:text-[#524F49]"
                />
                <p className="mt-1.5 text-xs leading-relaxed text-[#524F49]">
                  Paste only the syllabus. No marks, phone numbers or personal details.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="exam-date-input" className="block text-sm font-semibold text-[#131313]">
                    Exam date
                  </label>
                  <input
                    id="exam-date-input"
                    type="date"
                    required
                    min={minDate}
                    max={maxDate}
                    value={draft.examDate}
                    onChange={(e) => updateField("examDate", e.target.value)}
                    disabled={isLoading}
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#C9C2B6] bg-white px-3.5 py-2.5 text-base text-[#131313] tabular-nums disabled:bg-[#F7F4EF] disabled:text-[#524F49]"
                  />
                  {draft.examDate && daysUntilExam >= 1 && daysUntilExam <= 90 ? (
                    <p className="mt-1.5 text-xs text-[#524F49] tabular-nums">
                      {daysUntilExam} {daysUntilExam === 1 ? "study day" : "study days"} before {formatDisplayDate(draft.examDate)}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-xs text-[#524F49]">From tomorrow up to 90 days ahead.</p>
                  )}
                </div>

                <div>
                  <label htmlFor="hours-input" className="block text-sm font-semibold text-[#131313]">
                    Study hours per day
                  </label>
                  <select
                    id="hours-input"
                    value={draft.hoursPerDay}
                    onChange={(e) => updateField("hoursPerDay", Number(e.target.value))}
                    disabled={isLoading}
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#C9C2B6] bg-white px-3.5 py-2.5 text-base text-[#131313] tabular-nums disabled:bg-[#F7F4EF] disabled:text-[#524F49]"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((h) => (
                      <option key={h} value={h}>
                        {h} {h === 1 ? "hour" : "hours"} per day
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {validationErrors.length > 0 && (
              <div
                role="alert"
                className="mt-5 rounded-lg border border-[#E5B8B8] bg-[#FDF2F2] px-4 py-3 text-sm text-[#991B1B]"
              >
                <ul className="list-disc space-y-1 pl-4">
                  {validationErrors.map((err) => (
                    <li key={err}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="mt-5 rounded-lg border border-[#E5B8B8] bg-[#FDF2F2] px-4 py-3 text-sm text-[#991B1B]"
              >
                <p>{errorMessage}</p>
                {errorMessage !== "This does not look like a syllabus. Please paste the topics or units of one subject." && (
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => {
                      const errors = validateForm();
                      if (errors.length === 0) {
                        void onSubmit({
                          ...draft,
                          subject: draft.subject.trim(),
                          syllabus: draft.syllabus.trim(),
                        });
                      }
                    }}
                    className="mt-3 min-h-[40px] rounded-md border border-[#991B1B] bg-white px-4 py-2 text-sm font-semibold text-[#991B1B] transition-colors hover:bg-[#FEE2E2] disabled:opacity-60"
                  >
                    Try again
                  </button>
                )}
              </div>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#1E3BD8] px-5 py-3 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#172FB0] disabled:cursor-not-allowed disabled:opacity-75"
              >
                {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>{isLoading ? "Reading your syllabus..." : "Make my plan"}</span>
              </button>

              <button
                type="button"
                disabled={isLoading}
                onClick={handleTrySample}
                className="inline-flex min-h-[48px] items-center justify-center rounded-lg border border-[#C9C2B6] bg-white px-5 py-3 text-sm font-semibold text-[#131313] whitespace-nowrap transition-colors hover:bg-[#F7F4EF] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Try a sample
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
