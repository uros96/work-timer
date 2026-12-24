const pad = (n: number) => String(n).padStart(2, '0');

export function hhmmss(totalMs: number): string {
  const sign = totalMs < 0 ? '-' : '';
  let s = Math.floor(Math.abs(totalMs) / 1000);
  const h = Math.floor(s / 3600);
  s %= 3600;
  const m = Math.floor(s / 60);
  s %= 60;
  return `${sign}${pad(h)}:${pad(m)}:${pad(s)}`;
}

export function clock(d: Date | null, withSeconds = false): string {
  if (!d) return '—';
  const base = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return withSeconds ? `${base}:${pad(d.getSeconds())}` : base;
}

/** Short human duration: "3h 05m" or "42m". */
export function span(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 60000));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? `${h}h ${pad(m)}m` : `${m}m`;
}

/** Time only for today, date plus time for any other day. */
export function dateTime(d: Date, now: Date): string {
  const time = clock(d, true);
  return d.toDateString() === now.toDateString() ? time : `${d.toLocaleDateString()} ${time}`;
}
