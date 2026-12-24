export interface Row {
  type: string;
  date: Date;
  parts: string[];
  raw: string;
  /** WTIS marks a row `Valid? = No` when it was superseded, e.g. two Exits in a row. */
  valid: boolean;
}

const FULL = /^(\d{4})-(\d{2})-(\d{2})[T\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?$/;
const TIME_ONLY = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/;

function build(y: number, mo: number, d: number, h: number, mi: number, s: number): Date | null {
  const date = new Date(y, mo - 1, d, h, mi, s);
  const valid =
    date.getFullYear() === y && date.getMonth() === mo - 1 && date.getDate() === d &&
    h < 24 && mi < 60 && s < 60;
  return valid ? date : null;
}

/** Accepts `YYYY-MM-DD HH:MM[:SS]` or a bare `HH:MM[:SS]`, which means today. */
export function parseTimestamp(raw: string | undefined, today: Date = new Date()): Date | null {
  const text = (raw ?? '').trim();

  const full = FULL.exec(text);
  if (full) {
    const [y, mo, d, h, mi, s] = full.slice(1).map((v) => Number(v ?? 0));
    return build(y, mo, d, h, mi, s);
  }

  const time = TIME_ONLY.exec(text);
  if (time) {
    const [h, mi, s] = time.slice(1).map((v) => Number(v ?? 0));
    return build(today.getFullYear(), today.getMonth() + 1, today.getDate(), h, mi, s);
  }

  return null;
}

export function parseRows(raw: string, today: Date = new Date()): { rows: Row[]; warnings: string[] } {
  const warnings: string[] = [];
  const rows: Row[] = [];

  for (const line of raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
    const parts = line.split(/\t+| {2,}/);
    const type = (parts[0] ?? '').trim();
    // The table header, when it was copied along with the rows.
    if (/^type$/i.test(type)) continue;

    const date = parseTimestamp(parts[2] ?? parts[1], today);

    if (!type || !date) {
      warnings.push(`Skipping invalid row: ${line}`);
      continue;
    }
    const valid = !(parts.length >= 5 && parts[parts.length - 1].trim().toLowerCase() === 'no');
    rows.push({ type, date, parts, raw: line, valid });
  }

  return { rows, warnings };
}
