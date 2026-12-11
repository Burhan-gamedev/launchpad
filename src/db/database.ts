import Dexie, { type Table } from 'dexie';
import type { AppSetting, Idea, Log, Project, Review, TodayFocus } from '../logic/types.ts';

export class LaunchpadDatabase extends Dexie {
  projects!: Table<Project, string>;
  logs!: Table<Log, string>;
  ideas!: Table<Idea, string>;
  focuses!: Table<TodayFocus, string>;
  reviews!: Table<Review, string>;
  settings!: Table<AppSetting, string>;

  constructor(name = 'launchpad-db') {
    super(name);
    this.version(1).stores({
      projects: 'id, status, deadline, createdAt, updatedAt',
      logs: 'id, projectId, date, [projectId+date], createdAt',
      ideas: 'id, status, unlockAt, createdAt',
      focuses: 'date, id, createdAt',
      reviews: 'id, weekStart, createdAt',
    });
    this.version(2).stores({
      projects: 'id, status, deadline, createdAt, updatedAt',
      logs: 'id, projectId, date, [projectId+date], createdAt',
      ideas: 'id, status, unlockAt, createdAt',
      focuses: 'date, id, createdAt',
      reviews: 'id, weekStart, createdAt',
      settings: 'key, id, updatedAt',
    });
  }
}

export const db = new LaunchpadDatabase();

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
