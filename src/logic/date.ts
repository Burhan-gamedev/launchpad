const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function toLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  return `${year}-${month}-${day}`;
}

export function isValidDateString(dateStr: string): boolean {
  const match = DATE_RE.exec(dateStr);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const candidate = new Date(year, month - 1, day);
  return (
    candidate.getFullYear() === year &&
    candidate.getMonth() === month - 1 &&
    candidate.getDate() === day
  );
}

export function parseLocalDateString(dateStr: string): Date {
  if (!isValidDateString(dateStr)) {
    throw new Error(`Invalid local calendar date: "${dateStr}"`);
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

export function addDaysToLocalDate(dateStr: string, days: number): string {
  const base = parseLocalDateString(dateStr);
  base.setDate(base.getDate() + days);
  return toLocalDateString(base);
}

export function diffLocalCalendarDays(fromDateStr: string, toDateStr: string): number {
  const from = parseLocalDateString(fromDateStr);
  const to = parseLocalDateString(toDateStr);
  const fromUtc = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const toUtc = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((toUtc - fromUtc) / MS_PER_DAY);
}

export function getMondayWeekStart(dateStr: string): string {
  const date = parseLocalDateString(dateStr);
  const dayOfWeek = date.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const daysSinceMonday = (dayOfWeek + 6) % 7;
  return addDaysToLocalDate(dateStr, -daysSinceMonday);
}

export function getLastNDays(endDateStr: string, count: number): string[] {
  if (count <= 0) return [];
  const result: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    result.push(addDaysToLocalDate(endDateStr, -i));
  }
  return result;
}

export function isTodayFocusEditable(focusDateStr: string, now: Date = new Date()): boolean {
  return focusDateStr === toLocalDateString(now);
}

export function formatShortDate(dateStr: string): string {
  const d = parseLocalDateString(dateStr);
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function formatLongDate(dateStr: string): string {
  const d = parseLocalDateString(dateStr);
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
