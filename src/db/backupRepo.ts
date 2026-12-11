import { validateBackupPayload } from '../logic/index.ts';
import type { LaunchpadBackup } from '../logic/types.ts';
import { db } from './database.ts';
import { ValidationError } from './errors.ts';

export async function exportAllData(): Promise<LaunchpadBackup> {
  const [projects, logs, ideas, focuses, reviews] = await Promise.all([
    db.projects.toArray(),
    db.logs.toArray(),
    db.ideas.toArray(),
    db.focuses.toArray(),
    db.reviews.toArray(),
  ]);

  return {
    version: 1,
    exportedAt: Date.now(),
    projects,
    logs,
    ideas,
    focuses,
    reviews,
  };
}

export async function importBackupData(raw: unknown): Promise<LaunchpadBackup> {
  const validation = validateBackupPayload(raw);
  if (!validation.valid) {
    throw new ValidationError(validation.error);
  }

  const payload = validation.data;
  await db.transaction(
    'rw',
    [db.projects, db.logs, db.ideas, db.focuses, db.reviews],
    async () => {
      await Promise.all([
        db.projects.clear(),
        db.logs.clear(),
        db.ideas.clear(),
        db.focuses.clear(),
        db.reviews.clear(),
      ]);

      if (payload.projects.length > 0) await db.projects.bulkAdd(payload.projects);
      if (payload.logs.length > 0) await db.logs.bulkAdd(payload.logs);
      if (payload.ideas.length > 0) await db.ideas.bulkAdd(payload.ideas);
      if (payload.focuses.length > 0) await db.focuses.bulkAdd(payload.focuses);
      if (payload.reviews.length > 0) await db.reviews.bulkAdd(payload.reviews);
    }
  );

  return payload;
}

export async function clearAllData(): Promise<void> {
  await db.transaction(
    'rw',
    [db.projects, db.logs, db.ideas, db.focuses, db.reviews, db.settings],
    async () => {
      await Promise.all([
        db.projects.clear(),
        db.logs.clear(),
        db.ideas.clear(),
        db.focuses.clear(),
        db.reviews.clear(),
        db.settings.clear(),
      ]);
    }
  );
}
