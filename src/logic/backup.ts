import { isValidDateString } from './date.ts';
import { countActiveProjects, MAX_ACTIVE_PROJECTS, MAX_LOG_LENGTH } from './projects.ts';
import type {
  Idea,
  IdeaStatus,
  LaunchpadBackup,
  Log,
  Project,
  ProjectStatus,
  Review,
  TodayFocus,
} from './types.ts';

const PROJECT_STATUSES: ReadonlySet<string> = new Set<ProjectStatus>([
  'active',
  'paused',
  'completed',
  'abandoned',
]);

const IDEA_STATUSES: ReadonlySet<string> = new Set<IdeaStatus>([
  'parked',
  'promoted',
  'discarded',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function validateBackupPayload(
  raw: unknown
): { valid: true; data: LaunchpadBackup } | { valid: false; error: string } {
  if (!isRecord(raw)) {
    return { valid: false, error: 'Backup root must be a JSON object.' };
  }

  if (raw.version !== 1) {
    return { valid: false, error: 'Unsupported or missing backup version (expected version: 1).' };
  }

  if (!isFiniteNumber(raw.exportedAt)) {
    return { valid: false, error: 'Invalid exportedAt timestamp.' };
  }

  if (
    !Array.isArray(raw.projects) ||
    !Array.isArray(raw.logs) ||
    !Array.isArray(raw.ideas) ||
    !Array.isArray(raw.focuses) ||
    !Array.isArray(raw.reviews)
  ) {
    return {
      valid: false,
      error: 'Backup must contain projects, logs, ideas, focuses, and reviews arrays.',
    };
  }

  const projects: Project[] = [];
  for (let i = 0; i < raw.projects.length; i++) {
    const item = raw.projects[i];
    if (!isRecord(item)) {
      return { valid: false, error: `projects[${i}] is not an object.` };
    }
    if (
      !isNonEmptyString(item.id) ||
      !isNonEmptyString(item.name) ||
      typeof item.description !== 'string' ||
      typeof item.status !== 'string' ||
      !PROJECT_STATUSES.has(item.status) ||
      !isFiniteNumber(item.createdAt) ||
      !isFiniteNumber(item.updatedAt)
    ) {
      return { valid: false, error: `projects[${i}] has invalid or missing fields.` };
    }
    if (item.deadline !== undefined && (typeof item.deadline !== 'string' || !isValidDateString(item.deadline))) {
      return { valid: false, error: `projects[${i}].deadline must be YYYY-MM-DD.` };
    }
    projects.push({
      id: item.id,
      name: item.name.trim(),
      description: item.description,
      status: item.status as ProjectStatus,
      ...(item.deadline !== undefined ? { deadline: item.deadline } : {}),
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    });
  }

  if (countActiveProjects(projects) > MAX_ACTIVE_PROJECTS) {
    return {
      valid: false,
      error: `Backup violates active project limit (found more than ${MAX_ACTIVE_PROJECTS} active projects).`,
    };
  }

  const logs: Log[] = [];
  for (let i = 0; i < raw.logs.length; i++) {
    const item = raw.logs[i];
    if (!isRecord(item)) {
      return { valid: false, error: `logs[${i}] is not an object.` };
    }
    if (
      !isNonEmptyString(item.id) ||
      !isNonEmptyString(item.projectId) ||
      typeof item.date !== 'string' ||
      !isValidDateString(item.date) ||
      !isNonEmptyString(item.text) ||
      item.text.length > MAX_LOG_LENGTH ||
      !isFiniteNumber(item.createdAt)
    ) {
      return { valid: false, error: `logs[${i}] has invalid or missing fields.` };
    }
    const updatedAt = isFiniteNumber(item.updatedAt) ? item.updatedAt : item.createdAt;
    logs.push({
      id: item.id,
      projectId: item.projectId,
      date: item.date,
      text: item.text,
      createdAt: item.createdAt,
      updatedAt,
    });
  }

  const ideas: Idea[] = [];
  for (let i = 0; i < raw.ideas.length; i++) {
    const item = raw.ideas[i];
    if (!isRecord(item)) {
      return { valid: false, error: `ideas[${i}] is not an object.` };
    }
    if (
      !isNonEmptyString(item.id) ||
      !isNonEmptyString(item.title) ||
      typeof item.status !== 'string' ||
      !IDEA_STATUSES.has(item.status) ||
      !isFiniteNumber(item.unlockAt) ||
      !isFiniteNumber(item.createdAt) ||
      !isFiniteNumber(item.updatedAt)
    ) {
      return { valid: false, error: `ideas[${i}] has invalid or missing fields.` };
    }
    if (item.notes !== undefined && typeof item.notes !== 'string') {
      return { valid: false, error: `ideas[${i}].notes must be a string.` };
    }
    ideas.push({
      id: item.id,
      title: item.title.trim(),
      ...(item.notes !== undefined ? { notes: item.notes } : {}),
      status: item.status as IdeaStatus,
      unlockAt: item.unlockAt,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    });
  }

  const focuses: TodayFocus[] = [];
  for (let i = 0; i < raw.focuses.length; i++) {
    const item = raw.focuses[i];
    if (!isRecord(item)) {
      return { valid: false, error: `focuses[${i}] is not an object.` };
    }
    if (
      typeof item.date !== 'string' ||
      !isValidDateString(item.date) ||
      typeof item.text !== 'string'
    ) {
      return { valid: false, error: `focuses[${i}] has invalid or missing fields.` };
    }
    const now = raw.exportedAt;
    focuses.push({
      date: item.date,
      id: isNonEmptyString(item.id) ? item.id : `focus-${item.date}`,
      text: item.text,
      createdAt: isFiniteNumber(item.createdAt) ? item.createdAt : now,
      updatedAt: isFiniteNumber(item.updatedAt) ? item.updatedAt : now,
    });
  }

  const reviews: Review[] = [];
  for (let i = 0; i < raw.reviews.length; i++) {
    const item = raw.reviews[i];
    if (!isRecord(item)) {
      return { valid: false, error: `reviews[${i}] is not an object.` };
    }
    if (
      !isNonEmptyString(item.id) ||
      typeof item.weekStart !== 'string' ||
      !isValidDateString(item.weekStart) ||
      !isNonEmptyString(item.content) ||
      !isFiniteNumber(item.createdAt)
    ) {
      return { valid: false, error: `reviews[${i}] has invalid or missing fields.` };
    }
    const updatedAt = isFiniteNumber(item.updatedAt) ? item.updatedAt : item.createdAt;
    reviews.push({
      id: item.id,
      weekStart: item.weekStart,
      content: item.content,
      createdAt: item.createdAt,
      updatedAt,
    });
  }

  return {
    valid: true,
    data: {
      version: 1,
      exportedAt: raw.exportedAt,
      projects,
      logs,
      ideas,
      focuses,
      reviews,
    },
  };
}
