import type { Metrics } from './metrics';

export type SegmentKind = 'work' | 'over' | 'break' | 'left';

/** A stretch of the day. `from` and `to` are fractions of the arc, 0 to 1. */
export interface Segment {
  kind: SegmentKind;
  from: number;
  to: number;
}

export interface Day {
  segments: Segment[];
  /** Where the sun stands on the arc, 0 to 1. */
  sun: number;
  start: Date;
  /** Null while you are out, because the finish time is not known yet. */
  end: Date | null;
}

/** Lays the working day out on an arc running from the first Entry to the finish. */
export function layoutDay(m: Metrics): Day | null {
  const first = m.intervals[0];
  const last = m.intervals.at(-1);
  if (!first || !last) return null;

  const start = first.start.getTime();
  const lastEnd = last.end.getTime();
  const end = lastEnd + m.remainMs;
  const total = Math.max(end - start, 1);
  const at = (t: number) => (t - start) / total;

  const segments: Segment[] = [];
  const add = (kind: SegmentKind, from: number, to: number) => {
    if (to > from) segments.push({ kind, from: at(from), to: at(to) });
  };

  let toTarget = m.targetMs;
  m.intervals.forEach((interval, i) => {
    const from = interval.start.getTime();
    const to = interval.end.getTime();
    const split = Math.min(to, from + toTarget);
    add('work', from, split);
    add('over', split, to);
    toTarget -= Math.max(0, split - from);

    const next = m.intervals[i + 1];
    if (next) add('break', to, next.start.getTime());
  });
  add('left', lastEnd, end);

  const known = m.remainMs === 0 || last.open;
  return { segments, sun: at(lastEnd), start: first.start, end: known ? new Date(end) : null };
}
