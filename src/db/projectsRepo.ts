import { canActivateProject, isValidDateString } from '../logic/index.ts';
import type { Project, ProjectStatus } from '../logic/types.ts';
import { db, generateId } from './database.ts';
import { ActiveProjectLimitError, ValidationError } from './errors.ts';

export interface CreateProjectInput {
  name: string;
  description?: string;
  status?: ProjectStatus;
  deadline?: string;
}

export interface UpdateProjectPatch {
  name?: string;
  description?: string;
  status?: ProjectStatus;
  deadline?: string | null;
}

export async function listProjects(): Promise<Project[]> {
  const all = await db.projects.toArray();
  return all.sort((a, b) => {
    if (a.status === 'active' && b.status !== 'active') return -1;
    if (a.status !== 'active' && b.status === 'active') return 1;
    return b.updatedAt - a.updatedAt;
  });
}

export async function getProjectById(id: string): Promise<Project | undefined> {
  return db.projects.get(id);
}

export async function createProject(input: CreateProjectInput): Promise<Project> {
  const name = input.name.trim();
  if (!name) {
    throw new ValidationError('Project name is required.');
  }
  const status: ProjectStatus = input.status ?? 'active';
  if (input.deadline !== undefined && input.deadline !== '' && !isValidDateString(input.deadline)) {
    throw new ValidationError('Deadline must be a valid YYYY-MM-DD date.');
  }

  const now = Date.now();
  const project: Project = {
    id: generateId(),
    name,
    description: (input.description ?? '').trim(),
    status,
    ...(input.deadline ? { deadline: input.deadline } : {}),
    createdAt: now,
    updatedAt: now,
  };

  return db.transaction('rw', db.projects, async () => {
    if (project.status === 'active') {
      const existing = await db.projects.toArray();
      const check = canActivateProject(existing);
      if (!check.allowed) {
        throw new ActiveProjectLimitError(check.reason);
      }
    }
    await db.projects.add(project);
    return project;
  });
}

export async function updateProject(
  id: string,
  patch: UpdateProjectPatch
): Promise<Project> {
  return db.transaction('rw', db.projects, async () => {
    const existing = await db.projects.get(id);
    if (!existing) {
      throw new ValidationError('Project not found.');
    }

    const nextName = patch.name !== undefined ? patch.name.trim() : existing.name;
    if (!nextName) {
      throw new ValidationError('Project name cannot be empty.');
    }

    const nextStatus = patch.status ?? existing.status;
    if (nextStatus === 'active') {
      const allProjects = await db.projects.toArray();
      const check = canActivateProject(allProjects, id);
      if (!check.allowed) {
        throw new ActiveProjectLimitError(check.reason);
      }
    }

    let nextDeadline = existing.deadline;
    if (patch.deadline === null || patch.deadline === '') {
      nextDeadline = undefined;
    } else if (patch.deadline !== undefined) {
      if (!isValidDateString(patch.deadline)) {
        throw new ValidationError('Deadline must be a valid YYYY-MM-DD date.');
      }
      nextDeadline = patch.deadline;
    }

    const updated: Project = {
      ...existing,
      name: nextName,
      description:
        patch.description !== undefined ? patch.description.trim() : existing.description,
      status: nextStatus,
      updatedAt: Date.now(),
    };

    if (nextDeadline !== undefined) {
      updated.deadline = nextDeadline;
    } else {
      delete updated.deadline;
    }

    await db.projects.put(updated);
    return updated;
  });
}

export async function deleteProject(id: string): Promise<void> {
  await db.transaction('rw', [db.projects, db.logs], async () => {
    await db.logs.where('projectId').equals(id).delete();
    await db.projects.delete(id);
  });
}
