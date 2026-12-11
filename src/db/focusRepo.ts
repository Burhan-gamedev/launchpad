import { isTodayFocusEditable, isValidDateString } from '../logic/index.ts';
import type { TodayFocus } from '../logic/types.ts';
import { db, generateId } from './database.ts';
import { FocusReadOnlyError, ValidationError } from './errors.ts';

export async function listFocuses(): Promise<TodayFocus[]> {
  const all = await db.focuses.toArray();
  return all.sort((a, b) => b.date.localeCompare(a.date));
}

export async function getFocusByDate(date: string): Promise<TodayFocus | undefined> {
  return db.focuses.get(date);
}

export async function upsertTodayFocus(date: string, rawText: string): Promise<TodayFocus> {
  if (!isValidDateString(date)) {
    throw new ValidationError('Invalid focus date.');
  }
  if (!isTodayFocusEditable(date, new Date())) {
    throw new FocusReadOnlyError('Only today’s focus can be edited.');
  }

  const text = rawText.replace(/[\r\n\t]+/g, ' ').trim();
  const now = Date.now();

  return db.transaction('rw', db.focuses, async () => {
    const existing = await db.focuses.get(date);
    const record: TodayFocus = existing
      ? {
          ...existing,
          text,
          updatedAt: now,
        }
      : {
          date,
          id: generateId(),
          text,
          createdAt: now,
          updatedAt: now,
        };
    await db.focuses.put(record);
    return record;
  });
}
