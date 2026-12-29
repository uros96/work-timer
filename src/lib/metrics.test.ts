import { describe, expect, it } from 'vitest';
import { compute, hhmmss } from './metrics';
import { parseTimestamp } from './parser';

const fullDayLog = `Entry\tHQ\t2024-05-01 09:00:00
Exit\tHQ\t2024-05-01 12:00:00
Entry\tHQ\t2024-05-01 12:30:00
Exit\tHQ\t2024-05-01 17:00:00`;

const duplicateEntryLog = `Entry\tHQ\t2024-05-02 09:00:00
Entry\tHQ\t2024-05-02 10:00:00
Exit\tHQ\t2024-05-02 11:00:00`;

const exitOnlyLog = `Exit\tHQ\t2024-05-03 10:00:00`;

const invalidRowsLog = `Entry\tHQ\t2024-05-04 09:00:00
Entry\tHQ\tinvalid
Exit\tHQ\t2024-05-04 17:00:00`;

describe('hhmmss', () => {
  it('pads time and handles negatives', () => {
    expect(hhmmss(3_661_000)).toBe('01:01:01');
    expect(hhmmss(-3_600_000)).toBe('-01:00:00');
  });
});

describe('parseTimestamp', () => {
  const today = new Date(2024, 4, 6, 15, 0, 0);

  it('reads a full date with and without seconds', () => {
    expect(parseTimestamp('2024-05-01 09:30', today)).toEqual(new Date(2024, 4, 1, 9, 30, 0));
    expect(parseTimestamp('2024-05-01 09:30:15', today)).toEqual(new Date(2024, 4, 1, 9, 30, 15));
  });

  it('tolerates extra whitespace between date and time', () => {
    expect(parseTimestamp('2024-05-01   09:30', today)).toEqual(new Date(2024, 4, 1, 9, 30, 0));
  });

  it('treats a bare time as today', () => {
    expect(parseTimestamp('08:15:30', today)).toEqual(new Date(2024, 4, 6, 8, 15, 30));
  });

  it('rejects impossible values', () => {
    expect(parseTimestamp('2024-02-31 10:00', today)).toBeNull();
    expect(parseTimestamp('25:00', today)).toBeNull();
    expect(parseTimestamp('invalid', today)).toBeNull();
  });
});

describe('compute', () => {
  it('handles a full day with one break', () => {
    const r = compute(fullDayLog);
    expect(r.intervals).toHaveLength(2);
    expect(r.totalWorkMs).toBe(27_000_000);
    expect(r.totalBreakMs).toBe(1_800_000);
    expect(r.hasBreak).toBe(true);
    expect(r.targetMs).toBe(27_000_000);
    expect(r.remainMs).toBe(0);
    expect(r.overtimeMs).toBe(0);
    expect(r.firstEntryTime).toBeInstanceOf(Date);
    expect(r.lastTime).toBeInstanceOf(Date);
    expect(r.predictedEnd).toBeNull();
    expect(r.warnings).toEqual([]);
  });

  it('warns about a duplicate entry', () => {
    const r = compute(duplicateEntryLog);
    expect(r.warnings).toHaveLength(1);
    expect(r.warnings[0]).toMatch(/Duplicate Entry/);
    expect(r.intervals).toHaveLength(2);
    expect(r.totalWorkMs).toBe(7_200_000);
  });

  it('warns when an exit has no entry', () => {
    const r = compute(exitOnlyLog);
    expect(r.warnings).toHaveLength(1);
    expect(r.warnings[0]).toMatch(/Exit without a prior Entry/);
    expect(r.intervals).toHaveLength(0);
    expect(r.totalWorkMs).toBe(0);
    expect(r.targetMs).toBe(27_000_000); // 2024-05-03 is a Friday.
  });

  it('includes parse warnings for invalid rows', () => {
    const r = compute(invalidRowsLog);
    expect(r.intervals).toHaveLength(1);
    expect(r.warnings).toHaveLength(1);
    expect(r.warnings[0]).toMatch(/Skipping invalid row/);
  });

  it('predicts the finish time for a running day', () => {
    const now = new Date(2024, 4, 6, 12, 0, 0);
    const r = compute('Entry\tHQ\t09:00', now);
    expect(r.intervals[0].open).toBe(true);
    expect(r.totalWorkMs).toBe(3 * 3_600_000);
    expect(r.predictedEnd).toEqual(new Date(2024, 4, 6, 17, 0, 0));
  });

  it('gives no prediction while out on a break', () => {
    const now = new Date(2024, 4, 6, 12, 30, 0);
    const r = compute('Entry\tHQ\t09:00\nExit\tHQ\t12:00', now);
    expect(r.predictedEnd).toBeNull();
    expect(r.remainMs).toBe(5 * 3_600_000);
  });

  it('closes the day on an exit marked "yes yes"', () => {
    const now = new Date(2024, 4, 6, 23, 0, 0);
    const r = compute('Entry\tHQ\t09:00\nExit\tHQ\t16:00\tyes\tyes', now);
    expect(r.intervals[0].open).toBe(false);
    expect(r.totalWorkMs).toBe(7 * 3_600_000);
  });

  it('ignores rows that WTIS marked as not valid', () => {
    const now = new Date(2024, 4, 6, 20, 0, 0);
    const log = [
      'Entry\tHQ\t2024-05-06 09:00:00\tYes\tYes',
      'Exit\tHQ\t2024-05-06 12:00:00\tYes\tNo',
      'Exit\tHQ\t2024-05-06 17:00:00\tYes\tYes',
    ].join('\n');
    const r = compute(log, now);
    expect(r.warnings).toEqual([]);
    expect(r.intervals).toHaveLength(1);
    expect(r.totalWorkMs).toBe(8 * 3_600_000);
  });

  it('reads a real WTIS day pasted from the table', () => {
    const now = new Date(2026, 11, 24, 20, 0, 0);
    const log = [
      'Entry\tMain entrance (A 1)\t2026-12-24 09:46:21\tYes\tYes',
      'Exit\tMain entrance (A 1)\t2026-12-24 13:17:40\tYes\tYes',
      'Entry\tMain entrance (A 1)\t2026-12-24 13:24:27\tYes\tYes',
      'Exit\tMain entrance (A 1)\t2026-12-24 19:05:29\tYes\tYes',
    ].join('\n');
    const r = compute(log, now);
    expect(r.warnings).toEqual([]);
    expect(r.totalWorkMs).toBe(33_141_000);
    expect(r.totalBreakMs).toBe(407_000);
  });

  it('ignores a copied table header', () => {
    const r = compute('Type\tLocation\tTime\tProcessed?\tValid?\nEntry\tHQ\t09:00', new Date(2024, 4, 6, 10, 0, 0));
    expect(r.warnings).toEqual([]);
    expect(r.intervals).toHaveLength(1);
  });

  it('treats an Entry that is still processing as a running interval', () => {
    const now = new Date(2024, 4, 6, 10, 0, 0);
    const r = compute('Entry\tHQ\t2024-05-06 09:00:00\tProcessing\tYes', now);
    expect(r.intervals[0].open).toBe(true);
    expect(r.totalWorkMs).toBe(3_600_000);
  });

  it('credits a short break only for the time it lasted', () => {
    const now = new Date(2024, 4, 6, 20, 0, 0);
    const mk = (mins: number) => compute(`Entry\tHQ\t09:00\nExit\tHQ\t12:00\nEntry\tHQ\t${String(12 + Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`, now);
    expect(mk(7).targetMs).toBe(8 * 3_600_000 - 7 * 60_000);
    expect(mk(30).targetMs).toBe(7.5 * 3_600_000);
    expect(mk(60).targetMs).toBe(7.5 * 3_600_000);
  });

  it('leaves at the same time for any break up to 30 minutes', () => {
    const now = new Date(2024, 4, 6, 15, 0, 0);
    const leave = (back: string) => compute(`Entry\tHQ\t09:00\nExit\tHQ\t12:00\nEntry\tHQ\t${back}`, now).predictedEnd;
    expect(leave('12:07')).toEqual(new Date(2024, 4, 6, 17, 0, 0));
    expect(leave('12:30')).toEqual(new Date(2024, 4, 6, 17, 0, 0));
    expect(leave('13:00')).toEqual(new Date(2024, 4, 6, 17, 30, 0));
  });

  it('counts only the latest day of a multi-day log', () => {
    const now = new Date(2024, 4, 6, 20, 0, 0);
    const log = [
      'Entry\tHQ\t2024-05-05 09:00',
      'Exit\tHQ\t2024-05-05 17:00',
      'Entry\tHQ\t2024-05-06 09:00',
      'Exit\tHQ\t2024-05-06 17:00',
    ].join('\n');
    const r = compute(log, now);
    expect(r.totalWorkMs).toBe(8 * 3_600_000);
    expect(r.totalBreakMs).toBe(0);
    expect(r.warnings).toEqual(['Showing only the latest day. 1 earlier day in the log ignored.']);
  });
});

describe('Friday mode', () => {
  const HOUR = 3_600_000;
  const thursday = new Date(2024, 4, 2, 10, 0, 0);
  const friday = new Date(2024, 4, 3, 10, 0, 0);
  const log = 'Entry\tHQ\t09:00';

  it('is on by default only on Fridays', () => {
    expect(compute(log, friday)).toMatchObject({ fridayMode: true, targetMs: 7.5 * HOUR });
    expect(compute(log, thursday)).toMatchObject({ fridayMode: false, targetMs: 8 * HOUR });
    expect(compute('', friday).fridayMode).toBe(true);
  });

  it('can be switched by hand for that day only', () => {
    expect(compute(log, thursday, { day: thursday.toDateString(), on: true }).targetMs).toBe(7.5 * HOUR);
    expect(compute(log, friday, { day: friday.toDateString(), on: false }).targetMs).toBe(8 * HOUR);
    expect(compute(log, friday, { day: thursday.toDateString(), on: false }).targetMs).toBe(7.5 * HOUR);
  });

  it('goes by the day in the log, not by today', () => {
    const r = compute('Entry\tHQ\t2024-05-03 09:00\nExit\tHQ\t2024-05-03 16:30', new Date(2024, 4, 6, 10, 0, 0));
    expect(r).toMatchObject({ fridayMode: true, remainMs: 0 });
  });

  it('counts only time in the office, so a break moves the finish later', () => {
    const leave = (back: string) => compute(`Entry\tHQ\t09:00\nExit\tHQ\t12:00\nEntry\tHQ\t${back}`, new Date(2024, 4, 3, 13, 0, 0));
    expect(leave('12:10').targetMs).toBe(7.5 * HOUR);
    expect(leave('12:10').predictedEnd).toEqual(new Date(2024, 4, 3, 16, 40, 0));
    expect(leave('12:30').predictedEnd).toEqual(new Date(2024, 4, 3, 17, 0, 0));
  });
});
