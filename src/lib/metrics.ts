import { parseRows, type Row } from './parser';

export { hhmmss } from './format';

export interface Interval {
  start: Date;
  end: Date;
  open: boolean;
}

export interface Metrics {
  intervals: Interval[];
  warnings: string[];
  totalWorkMs: number;
  totalBreakMs: number;
  hasBreak: boolean;
  targetMs: number;
  /** The day being counted: the latest one in the log, or today when the log is empty. */
  day: Date;
  fridayMode: boolean;
  remainMs: number;
  overtimeMs: number;
  firstEntryTime: Date | null;
  lastTime: Date | null;
  predictedEnd: Date | null;
}

/** Friday mode switched by hand. It only applies to the day it was switched on. */
export interface FridayChoice {
  day: string;
  on: boolean;
}

const HOUR = 3_600_000;
const FULL_DAY_MS = 8 * HOUR;
/** Friday mode counts only time in the office, so breaks earn no credit. */
const FRIDAY_MS = 7.5 * HOUR;
/** Breaks are paid up to this long; anything beyond it has to be made up. */
const PAID_BREAK_MS = 30 * 60_000;

function buildIntervals(rows: Row[], now: Date) {
  const intervals: Interval[] = [];
  const warnings: string[] = [];
  let entry: Date | null = null;

  for (const r of rows) {
    const t = r.type.toLowerCase();
    if (t.startsWith('entry')) {
      if (entry) {
        warnings.push('Duplicate Entry – previous interval closed at the next Entry.');
        intervals.push({ start: entry, end: r.date, open: false });
      }
      entry = r.date;
    } else if (t.startsWith('exit')) {
      if (entry) {
        intervals.push({ start: entry, end: r.date, open: false });
        entry = null;
      } else {
        warnings.push('Exit without a prior Entry – skipping this Exit.');
      }
    }
  }

  // Still inside the building: the last valid row is an Entry.
  if (entry) intervals.push({ start: entry, end: now, open: true });

  return { intervals, warnings };
}

function breakMs(intervals: Interval[]): number {
  let total = 0;
  for (let i = 0; i < intervals.length - 1; i++) {
    const gap = intervals[i + 1].start.getTime() - intervals[i].end.getTime();
    if (gap > 0) total += gap;
  }
  return total;
}

export function compute(raw: string, now: Date = new Date(), choice: FridayChoice | null = null): Metrics {
  const parsed = parseRows(raw, now);
  const validRows = parsed.rows
    .filter((r) => r.valid)
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  // Only the most recent day counts, so a log with earlier days doesn't turn the night into a break.
  const day = validRows.at(-1)?.date ?? now;
  const latest = day.toDateString();
  const rows = validRows.filter((r) => r.date.toDateString() === latest);
  const skippedDays = new Set(validRows.map((r) => r.date.toDateString())).size - 1;
  if (skippedDays > 0) {
    parsed.warnings.push(`Showing only the latest day. ${skippedDays} earlier day${skippedDays > 1 ? 's' : ''} in the log ignored.`);
  }
  const { intervals, warnings } = buildIntervals(rows, now);

  const totalWorkMs = intervals.reduce((sum, i) => sum + Math.max(0, i.end.getTime() - i.start.getTime()), 0);
  const totalBreakMs = breakMs(intervals);
  const hasBreak = totalBreakMs > 0;
  const fridayMode = choice?.day === latest ? choice.on : day.getDay() === 5;
  const targetMs = fridayMode ? FRIDAY_MS : FULL_DAY_MS - Math.min(totalBreakMs, PAID_BREAK_MS);

  const remainMs = Math.max(0, targetMs - totalWorkMs);
  const overtimeMs = Math.max(0, totalWorkMs - targetMs);

  const lastInterval = intervals.at(-1);
  const predictedEnd = remainMs > 0 && lastInterval?.open ? new Date(now.getTime() + remainMs) : null;

  return {
    intervals,
    warnings: [...parsed.warnings, ...warnings],
    totalWorkMs,
    totalBreakMs,
    hasBreak,
    targetMs,
    day,
    fridayMode,
    remainMs,
    overtimeMs,
    firstEntryTime: intervals[0]?.start ?? null,
    lastTime: lastInterval?.end ?? null,
    predictedEnd,
  };
}
