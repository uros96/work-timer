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
  remainMs: number;
  overtimeMs: number;
  firstEntryTime: Date | null;
  lastTime: Date | null;
  predictedEnd: Date | null;
}

const HOUR = 3_600_000;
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

export function compute(raw: string, now: Date = new Date()): Metrics {
  const parsed = parseRows(raw, now);
  const validRows = parsed.rows
    .filter((r) => r.valid)
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  // Only the most recent day counts, so a log with earlier days doesn't turn the night into a break.
  const latest = validRows.at(-1)?.date.toDateString();
  const rows = validRows.filter((r) => r.date.toDateString() === latest);
  const skippedDays = new Set(validRows.map((r) => r.date.toDateString())).size - 1;
  if (skippedDays > 0) {
    parsed.warnings.push(`Showing only the latest day. ${skippedDays} earlier day${skippedDays > 1 ? 's' : ''} in the log ignored.`);
  }
  const { intervals, warnings } = buildIntervals(rows, now);

  const totalWorkMs = intervals.reduce((sum, i) => sum + Math.max(0, i.end.getTime() - i.start.getTime()), 0);
  const totalBreakMs = breakMs(intervals);
  const hasBreak = totalBreakMs > 0;
  const targetMs = 8 * HOUR - Math.min(totalBreakMs, PAID_BREAK_MS);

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
    remainMs,
    overtimeMs,
    firstEntryTime: intervals[0]?.start ?? null,
    lastTime: lastInterval?.end ?? null,
    predictedEnd,
  };
}
