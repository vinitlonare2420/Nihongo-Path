import { getSharedDatabase, type NihongoPathDatabase } from '@/db/nihongoDb';
import { getProgressSnapshot } from '@/services/reviewRepository';
import { loadPreferencesFromDb, savePreferencesToDb } from '@/services/settingsRepository';
import { getDatasetStatus } from '@/services/vocabularyRepository';
import type { FoundationDataPort } from '@/types/foundation';

export function createDexieDataPort(
  db: NihongoPathDatabase = getSharedDatabase(),
): FoundationDataPort {
  return {
    backendKind: 'dexie-indexeddb',
    async getWorkspaceSnapshot() {
      const [dataset, progress] = await Promise.all([
        getDatasetStatus(db),
        getProgressSnapshot(db),
      ]);
      return { dataset, progress };
    },
    async loadPreferences() {
      return loadPreferencesFromDb(db);
    },
    async savePreferences(preferences) {
      await savePreferencesToDb(db, preferences);
    },
  };
}
