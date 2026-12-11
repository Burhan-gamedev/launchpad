import { describe, expect, it } from 'vitest';
import {
  addDaysToLocalDate,
  diffLocalCalendarDays,
  getLastNDays,
  getMondayWeekStart,
  isTodayFocusEditable,
  isValidDateString,
  pad2,
  parseLocalDateString,
  toLocalDateString,
} from '../date.ts';

describe('date helpers', () => {
  it('formats local date strings accurately around midnight edges', () => {
    const justBeforeMidnight = new Date(2026, 2, 14, 23, 59, 59, 999);
    const rightAfterMidnight = new Date(2026, 2, 15, 0, 0, 0, 1);

    expect(pad2(3)).toBe('03');
    expect(toLocalDateString(justBeforeMidnight)).toBe('2026-03-14');
    expect(toLocalDateString(rightAfterMidnight)).toBe('2026-03-15');
  });

  it('validates real calendar dates and rejects invalid ones', () => {
    expect(isValidDateString('2026-02-28')).toBe(true);
    expect(isValidDateString('2024-02-29')).toBe(true); // leap year
    expect(isValidDateString('2026-02-29')).toBe(false); // non-leap year
    expect(isValidDateString('2026-13-01')).toBe(false);
    expect(isValidDateString('2026-3-1')).toBe(false);
    expect(() => parseLocalDateString('2026-02-30')).toThrow();
  });

  it('adds calendar days across month, year, and DST boundaries', () => {
    expect(addDaysToLocalDate('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDaysToLocalDate('2026-01-01', -1)).toBe('2025-12-31');
    // Spring/fall DST window dates in US timezones
    expect(addDaysToLocalDate('2026-03-07', 2)).toBe('2026-03-09');
    expect(addDaysToLocalDate('2026-11-01', 1)).toBe('2026-11-02');
  });

  it('computes exact calendar day differences', () => {
    expect(diffLocalCalendarDays('2026-03-07', '2026-03-09')).toBe(2);
    expect(diffLocalCalendarDays('2026-12-10', '2026-12-10')).toBe(0);
    expect(diffLocalCalendarDays('2026-12-10', '2026-12-08')).toBe(-2);
  });

  it('computes Monday-start week boundaries correctly', () => {
    // 2026-12-07 is Monday, 2026-12-10 is Thursday, 2026-12-13 is Sunday
    expect(getMondayWeekStart('2026-12-07')).toBe('2026-12-07');
    expect(getMondayWeekStart('2026-12-10')).toBe('2026-12-07');
    expect(getMondayWeekStart('2026-12-13')).toBe('2026-12-07');
    expect(getMondayWeekStart('2026-12-14')).toBe('2026-12-14');
  });

  it('builds last N days ending on endDateStr', () => {
    expect(getLastNDays('2026-12-10', 3)).toEqual([
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
    ]);
    expect(getLastNDays('2026-12-10', 0)).toEqual([]);
  });

  it('enforces TodayFocus editability only on current local date', () => {
    const beforeMidnight = new Date(2026, 11, 10, 23, 59, 0);
    const afterMidnight = new Date(2026, 11, 11, 0, 0, 1);

    expect(isTodayFocusEditable('2026-12-10', beforeMidnight)).toBe(true);
    expect(isTodayFocusEditable('2026-12-10', afterMidnight)).toBe(false);
    expect(isTodayFocusEditable('2026-12-11', afterMidnight)).toBe(true);
  });
});
