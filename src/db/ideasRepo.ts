import {
  canActivateProject,
  canPromoteIdea,
  computeIdeaUnlockAt,
  isValidDateString,
} from '../logic/index.ts';
import type { Idea, Project } from '../logic/types.ts';
import { db, generateId } from './database.ts';
import { ActiveProjectLimitError, IdeaLockedError, ValidationError } from './errors.ts';

export interface CreateIdeaInput {
  title: string;
  notes?: string;
}

export interface PromoteIdeaOptions {
  pauseOrCompleteProjectId?: string;
  replacementStatus?: 'paused' | 'completed';
  deadline?: string;
}

export async function listIdeas(): Promise<Idea[]> {
  const all = await db.ideas.toArray();
  return all.sort((a, b) => b.createdAt - a.createdAt);
}

export async function createIdea(input: CreateIdeaInput): Promise<Idea> {
  const title = input.title.trim();
  if (!title) {
    throw new ValidationError('Idea title is required.');
  }

  const now = Date.now();
  const notes = input.notes?.trim();
  const idea: Idea = {
    id: generateId(),
    title,
    ...(notes ? { notes } : {}),
    status: 'parked',
    unlockAt: computeIdeaUnlockAt(now),
    createdAt: now,
    updatedAt: now,
  };

  await db.ideas.add(idea);
  return idea;
}

export async function discardIdea(id: string): Promise<Idea> {
  return db.transaction('rw', db.ideas, async () => {
    const idea = await db.ideas.get(id);
    if (!idea) {
      throw new ValidationError('Idea not found.');
    }
    const updated: Idea = {
      ...idea,
      status: 'discarded',
      updatedAt: Date.now(),
    };
    await db.ideas.put(updated);
    return updated;
  });
}

export async function deleteIdea(id: string): Promise<void> {
  await db.ideas.delete(id);
}

export async function promoteIdea(
  ideaId: string,
  options?: PromoteIdeaOptions
): Promise<{ idea: Idea; project: Project }> {
  if (options?.deadline && !isValidDateString(options.deadline)) {
    throw new ValidationError('Deadline must be a valid YYYY-MM-DD date.');
  }

  return db.transaction('rw', [db.ideas, db.projects], async () => {
    const now = Date.now();
    const idea = await db.ideas.get(ideaId);
    if (!idea) {
      throw new ValidationError('Idea not found.');
    }

    const lockCheck = canPromoteIdea(idea, now);
    if (!lockCheck.allowed) {
      throw new IdeaLockedError(lockCheck.reason);
    }

    if (options?.pauseOrCompleteProjectId) {
      const target = await db.projects.get(options.pauseOrCompleteProjectId);
      if (!target || target.status !== 'active') {
        throw new ValidationError('Selected project to deactivate is not currently active.');
      }
      await db.projects.put({
        ...target,
        status: options.replacementStatus ?? 'paused',
        updatedAt: now,
      });
    }

    const projects = await db.projects.toArray();
    const limitCheck = canActivateProject(projects);
    if (!limitCheck.allowed) {
      throw new ActiveProjectLimitError(limitCheck.reason);
    }

    const project: Project = {
      id: generateId(),
      name: idea.title,
      description: idea.notes ?? '',
      status: 'active',
      ...(options?.deadline ? { deadline: options.deadline } : {}),
      createdAt: now,
      updatedAt: now,
    };

    const promotedIdea: Idea = {
      ...idea,
      status: 'promoted',
      updatedAt: now,
    };

    await db.projects.add(project);
    await db.ideas.put(promotedIdea);

    return { idea: promotedIdea, project };
  });
}
