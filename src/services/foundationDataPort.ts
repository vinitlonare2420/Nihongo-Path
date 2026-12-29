import { readStoredPreferences, writeStoredPreferences } from '@/services/preferencesStorage';
import type {
  DailyReviewActivity,
  FoundationDataPort,
  StudyWorkspaceSnapshot,
} from '@/types/foundation';

function formatLocalDateIso(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function buildEmptyWeekActivity(referenceDate: Date): DailyReviewActivity[] {
  const formatter = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
  const days: DailyReviewActivity[] = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date(referenceDate);
    day.setDate(referenceDate.getDate() - offset);
    days.push({
      dateIso: formatLocalDateIso(day),
      label: formatter.format(day),
      reviewCount: 0,
    });
  }

  return days;
}

export function createEmptyWorkspaceSnapshot(
  referenceDate: Date = new Date(),
): StudyWorkspaceSnapshot {
  return {
    dataset: {
      hasImportedData: false,
      datasetVersion: null,
      totalLexemes: 0,
      n5Count: 0,
      n4Count: 0,
    },
    progress: {
      learnedCount: 0,
      learningCount: 0,
      newCount: 0,
      dueCount: 0,
      todayReviewedCount: 0,
      todayNewCount: 0,
      streakDays: 0,
      n5LearnedCount: 0,
      n4LearnedCount: 0,
      recentActivity: buildEmptyWeekActivity(referenceDate),
    },
  };
}

/**
 * Phase 1 local port returning zeroed, non-fabricated state.
 * Replaced/backed by Dexie IndexedDB repositories in Phase 2.
 */
export const foundationDataPort: FoundationDataPort = {
  backendKind: 'scaffold-local',
  async getWorkspaceSnapshot() {
    return createEmptyWorkspaceSnapshot();
  },
  async loadPreferences() {
    return readStoredPreferences();
  },
  async savePreferences(preferences) {
    writeStoredPreferences(preferences);
  },
};
