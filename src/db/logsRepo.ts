import { isValidDateString, toLocalDateString, validateLogText } from '../logic/index.ts';
import type { Log } from '../logic/types.ts';
import { db, generateId } from './database.ts';
import { ValidationError } from './errors.ts';

export interface CreateLogInput {
  projectId: string;
  text: string;
  date?: string;
}

export async function listLogs(): Promise<Log[]> {
  const all = await db.logs.toArray();
  return all.sort((a, b) => b.createdAt - a.createdAt);
}

export async function listLogsByDate(date: string): Promise<Log[]> {
  const logs = await db.logs.where('date').equals(date).toArray();
  return logs.sort((a, b) => b.createdAt - a.createdAt);
}

export async function listLogsByProject(projectId: string): Promise<Log[]> {
  const logs = await db.logs.where('projectId').equals(projectId).toArray();
  return logs.sort((a, b) => b.createdAt - a.createdAt);
}

export async function createLog(input: CreateLogInput): Promise<Log> {
  const validation = validateLogText(input.text);
  if (!validation.valid) {
    throw new ValidationError(validation.error ?? 'Invalid log text.');
  }

  const date = input.date ?? toLocalDateString();
  if (!isValidDateString(date)) {
    throw new ValidationError('Invalid log date.');
  }

  const now = Date.now();
  return db.transaction('rw', [db.projects, db.logs], async () => {
    const project = await db.projects.get(input.projectId);
    if (!project) {
      throw new ValidationError('Selected project does not exist.');
    }

    const log: Log = {
      id: generateId(),
      projectId: input.projectId,
      date,
      text: validation.normalized,
      createdAt: now,
      updatedAt: now,
    };
    await db.logs.add(log);
    return log;
  });
}

export async function deleteLog(id: string): Promise<void> {
  await db.logs.delete(id);
}
