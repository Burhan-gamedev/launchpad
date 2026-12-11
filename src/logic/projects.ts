import type { Log, Project } from './types.ts';

export const MAX_ACTIVE_PROJECTS = 2;
export const MAX_LOG_LENGTH = 200;

export function countActiveProjects(projects: readonly Pick<Project, 'status'>[]): number {
  return projects.filter((p) => p.status === 'active').length;
}

export function canActivateProject(
  projects: readonly Pick<Project, 'id' | 'status'>[],
  targetProjectId?: string
): { allowed: boolean; activeCount: number; reason?: string } {
  const activeProjects = projects.filter((p) => p.status === 'active');
  const alreadyActive =
    targetProjectId !== undefined && activeProjects.some((p) => p.id === targetProjectId);

  if (alreadyActive) {
    return { allowed: true, activeCount: activeProjects.length };
  }

  if (activeProjects.length >= MAX_ACTIVE_PROJECTS) {
    return {
      allowed: false,
      activeCount: activeProjects.length,
      reason: `Maximum ${MAX_ACTIVE_PROJECTS} active projects allowed. Pause or complete an active project first.`,
    };
  }

  return { allowed: true, activeCount: activeProjects.length };
}

export function normalizeLogText(raw: string): string {
  return raw.replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
}

export function validateLogText(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = normalizeLogText(raw);
  if (normalized.length === 0) {
    return { valid: false, normalized, error: 'Log entry cannot be empty.' };
  }
  if (normalized.length > MAX_LOG_LENGTH) {
    return {
      valid: false,
      normalized,
      error: `Log entry must be ${MAX_LOG_LENGTH} characters or fewer.`,
    };
  }
  return { valid: true, normalized };
}

export interface GroupedLogsByDate {
  date: string;
  logs: Log[];
}

export function groupLogsByDate(logs: readonly Log[]): GroupedLogsByDate[] {
  const byDate = new Map<string, Log[]>();
  for (const log of logs) {
    const existing = byDate.get(log.date);
    if (existing) {
      existing.push(log);
    } else {
      byDate.set(log.date, [log]);
    }
  }

  return Array.from(byDate.entries())
    .sort(([dateA], [dateB]) => dateB.localeCompare(dateA))
    .map(([date, dayLogs]) => ({
      date,
      logs: [...dayLogs].sort((a, b) => b.createdAt - a.createdAt),
    }));
}
