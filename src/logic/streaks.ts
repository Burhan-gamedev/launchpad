import { addDaysToLocalDate, diffLocalCalendarDays, getLastNDays, isValidDateString } from './date.ts';
import type { Log, Project } from './types.ts';

export function calculateStreak(logDates: Iterable<string>, todayStr: string): number {
  if (!isValidDateString(todayStr)) {
    throw new Error(`Invalid todayStr: "${todayStr}"`);
  }

  const uniqueDates = new Set<string>();
  for (const d of logDates) {
    if (isValidDateString(d)) {
      uniqueDates.add(d);
    }
  }

  const yesterdayStr = addDaysToLocalDate(todayStr, -1);
  let cursor: string;
  if (uniqueDates.has(todayStr)) {
    cursor = todayStr;
  } else if (uniqueDates.has(yesterdayStr)) {
    cursor = yesterdayStr;
  } else {
    return 0;
  }

  let streak = 0;
  while (uniqueDates.has(cursor)) {
    streak += 1;
    cursor = addDaysToLocalDate(cursor, -1);
  }
  return streak;
}

export function calculateProjectStreak(
  logs: readonly Log[],
  projectId: string,
  todayStr: string
): number {
  const projectDates = logs.filter((l) => l.projectId === projectId).map((l) => l.date);
  return calculateStreak(projectDates, todayStr);
}

export function calculateGlobalStreak(logs: readonly Log[], todayStr: string): number {
  const allDates = logs.map((l) => l.date);
  return calculateStreak(allDates, todayStr);
}

export interface DayActivityDot {
  date: string;
  hasLog: boolean;
  count: number;
}

export function getLast7DaysActivity(
  logs: readonly Log[],
  projectId: string,
  todayStr: string
): DayActivityDot[] {
  const counts = new Map<string, number>();
  for (const log of logs) {
    if (log.projectId !== projectId) continue;
    counts.set(log.date, (counts.get(log.date) ?? 0) + 1);
  }

  return getLastNDays(todayStr, 7).map((date) => {
    const count = counts.get(date) ?? 0;
    return {
      date,
      hasLog: count > 0,
      count,
    };
  });
}

export interface NearestDeadlineInfo {
  project: Project;
  deadline: string;
  daysRemaining: number;
  isUrgent: boolean;
}

export function getNearestActiveDeadline(
  projects: readonly Project[],
  todayStr: string
): NearestDeadlineInfo | null {
  const candidates: NearestDeadlineInfo[] = [];

  for (const project of projects) {
    if (project.status !== 'active' || !project.deadline) continue;
    if (!isValidDateString(project.deadline)) continue;
    const daysRemaining = diffLocalCalendarDays(todayStr, project.deadline);
    candidates.push({
      project,
      deadline: project.deadline,
      daysRemaining,
      isUrgent: daysRemaining <= 3,
    });
  }

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => a.daysRemaining - b.daysRemaining);
  return candidates[0];
}
