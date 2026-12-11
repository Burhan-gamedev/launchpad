import type { AppSetting } from '../logic/types.ts';
import { db, generateId } from './database.ts';

const GEMINI_API_KEY_SETTING = 'geminiApiKey';

export async function getGeminiApiKey(): Promise<string> {
  const record = await db.settings.get(GEMINI_API_KEY_SETTING);
  return record?.value ?? '';
}

export async function setGeminiApiKey(rawKey: string): Promise<string> {
  const value = rawKey.trim();
  if (!value) {
    await db.settings.delete(GEMINI_API_KEY_SETTING);
    return '';
  }

  const now = Date.now();
  await db.transaction('rw', db.settings, async () => {
    const existing = await db.settings.get(GEMINI_API_KEY_SETTING);
    const record: AppSetting = existing
      ? {
          ...existing,
          value,
          updatedAt: now,
        }
      : {
          key: GEMINI_API_KEY_SETTING,
          id: generateId(),
          value,
          createdAt: now,
          updatedAt: now,
        };
    await db.settings.put(record);
  });

  return value;
}

export async function clearGeminiApiKey(): Promise<void> {
  await db.settings.delete(GEMINI_API_KEY_SETTING);
}
