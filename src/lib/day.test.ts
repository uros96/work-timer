import { describe, expect, it } from 'vitest';
import { layoutDay } from './day';
import { compute } from './metrics';

const at = (h: number, m = 0) => new Date(2024, 4, 6, h, m);
const day = (log: string, now: Date) => layoutDay(compute(log, now));

describe('layoutDay', () => {
  it('is empty without intervals', () => {
    expect(day('', at(9))).toBeNull();
  });

  it('places the sun by how much of the day has passed', () => {
    const d = day('Entry\tHQ\t09:00', at(13))!;
    expect(d.sun).toBe(0.5);
    expect(d.end).toEqual(at(17));
    expect(d.segments.map((s) => s.kind)).toEqual(['work', 'left']);
  });

  it('covers the whole arc in order, breaks included', () => {
    const d = day('Entry\tHQ\t09:00\nExit\tHQ\t12:00\nEntry\tHQ\t12:30', at(15))!;
    expect(d.segments.map((s) => s.kind)).toEqual(['work', 'break', 'work', 'left']);
    expect(d.segments[0].from).toBe(0);
    expect(d.segments.at(-1)!.to).toBe(1);
    d.segments.slice(1).forEach((s, i) => expect(s.from).toBe(d.segments[i].to));
  });

  it('splits time past the target into overtime', () => {
    const d = day('Entry\tHQ\t09:00', at(19))!;
    expect(d.sun).toBe(1);
    expect(d.segments).toEqual([
      { kind: 'work', from: 0, to: 0.8 },
      { kind: 'over', from: 0.8, to: 1 },
    ]);
  });

  it('has no finish time while you are out', () => {
    expect(day('Entry\tHQ\t09:00\nExit\tHQ\t12:00', at(12, 10))!.end).toBeNull();
  });
});
