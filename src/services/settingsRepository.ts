import type { NihongoPathDatabase } from '@/db/nihongoDb';
import { normalizePreferences } from '@/services/preferencesStorage';
import type { UserPreferences } from '@/types/foundation';

export const USER_PREFERENCES_SETTING_KEY = 'userPreferences';

export async function getSetting<T = unknown>(
  db: NihongoPathDatabase,
  key: string,
): Promise<T | undefined> {
  const row = await db.settings.get(key);
  return row?.value as T | undefined;
}

export async function setSetting(
  db: NihongoPathDatabase,
  key: string,
  value: unknown,
): Promise<void> {
  await db.settings.put({ key, value });
}

export async function loadPreferencesFromDb(db: NihongoPathDatabase): Promise<UserPreferences> {
  const stored = await getSetting<Partial<UserPreferences>>(db, USER_PREFERENCES_SETTING_KEY);
  return normalizePreferences(stored);
}

export async function savePreferencesToDb(
  db: NihongoPathDatabase,
  preferences: UserPreferences,
): Promise<void> {
  await setSetting(db, USER_PREFERENCES_SETTING_KEY, normalizePreferences(preferences));
}
