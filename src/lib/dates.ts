const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/**
 * Returns today's date in the device's local timezone as YYYY-MM-DD.
 * Never uses UTC / toISOString().
 */
export function getLocalToday(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

export function parseLocalDate(dateStr: string): Date {
  const parts = dateStr.split("-").map(Number);
  const year = parts[0] || 2026;
  const month = (parts[1] || 1) - 1;
  const day = parts[2] || 1;
  return new Date(year, month, day, 12, 0, 0, 0);
}

export function toLocalDateString(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function addLocalDays(dateStr: string, offsetDays: number): string {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + offsetDays);
  return toLocalDateString(d);
}

/**
 * Returns whole calendar days from startDateStr to endDateStr (end - start).
 */
export function diffLocalDays(startDateStr: string, endDateStr: string): number {
  const start = parseLocalDate(startDateStr);
  const end = parseLocalDate(endDateStr);
  const startMid = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const endMid = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.round((endMid - startMid) / (24 * 60 * 60 * 1000));
}

/**
 * Formats YYYY-MM-DD as "Thu, 24 Dec".
 */
export function formatDisplayDate(dateStr: string): string {
  const d = parseLocalDate(dateStr);
  const dayName = SHORT_DAYS[d.getDay()];
  const dayNum = d.getDate();
  const monthName = SHORT_MONTHS[d.getMonth()];
  return `${dayName}, ${dayNum} ${monthName}`;
}

/**
 * Formats timestamp ISO string as a short local time string like "2:15 pm".
 */
export function formatShortLocalTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

/**
 * Returns all local dates from startDate inclusive up to endDate exclusive.
 */
export function getDatesBeforeExam(startDate: string, examDate: string): string[] {
  const count = diffLocalDays(startDate, examDate);
  if (count <= 0) return [];
  const dates: string[] = [];
  for (let i = 0; i < count; i += 1) {
    dates.push(addLocalDays(startDate, i));
  }
  return dates;
}

export function formatMinutes(totalMinutes: number): string {
  if (totalMinutes <= 0) return "0 min";
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (mins === 0) return `${hrs} hr`;
  return `${hrs} hr ${mins} min`;
}
