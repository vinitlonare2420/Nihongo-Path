import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_PREFERENCES } from '@/constants/studyOptions';
import { NihongoPathDatabase } from '@/db/nihongoDb';
import { createEmptyWorkspaceSnapshot } from '@/services/foundationDataPort';
import {
  PREFERENCES_STORAGE_KEY,
  applyThemeToDocument,
  normalizePreferences,
  readStoredPreferences,
  resolveTheme,
  writeStoredPreferences,
} from '@/services/preferencesStorage';
import { appendReviewLog, listReviewLogsForLexeme } from '@/services/reviewRepository';
import { getSetting, setSetting } from '@/services/settingsRepository';
import {
  DEFAULT_EASE,
  MAX_EASE,
  MAX_INTERVAL_DAYS,
  MIN_EASE,
  clampEase,
  clampIntervalDays,
  normalizeReviewState,
} from '@/services/studyScheduler';

const createdDbNames: string[] = [];

function createTestDb(): NihongoPathDatabase {
  const name = `nihongo-coverage-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  createdDbNames.push(name);
  return new NihongoPathDatabase(name);
}

afterEach(async () => {
  window.localStorage.clear();
  document.documentElement.classList.remove('dark');
  delete document.documentElement.dataset.theme;
  while (createdDbNames.length > 0) {
    const name = createdDbNames.pop();
    if (name) {
      await Dexie.delete(name);
    }
  }
});

describe('preferencesStorage helpers', () => {
  it('normalizes partial, null, and invalid preference values safely', () => {
    expect(normalizePreferences(null)).toEqual(DEFAULT_PREFERENCES);
    expect(normalizePreferences(undefined)).toEqual(DEFAULT_PREFERENCES);

    expect(
      normalizePreferences({
        dailyNewWordTarget: 999,
        defaultLevel: 'INVALID' as typeof DEFAULT_PREFERENCES.defaultLevel,
        cardDirection: 'en-ja',
        theme: 'dark',
        furigana: 'on-reveal',
      }),
    ).toEqual({
      dailyNewWordTarget: 50,
      defaultLevel: 'N5',
      cardDirection: 'en-ja',
      theme: 'dark',
      furigana: 'on-reveal',
    });
  });

  it('reads, writes, and recovers from corrupted localStorage preferences', () => {
    expect(readStoredPreferences()).toEqual(DEFAULT_PREFERENCES);

    const custom = {
      ...DEFAULT_PREFERENCES,
      defaultLevel: 'N4' as const,
      dailyNewWordTarget: 20,
      theme: 'dark' as const,
    };
    writeStoredPreferences(custom);
    expect(readStoredPreferences()).toEqual(custom);

    window.localStorage.setItem(PREFERENCES_STORAGE_KEY, '{not-valid-json');
    expect(readStoredPreferences()).toEqual(DEFAULT_PREFERENCES);
  });

  it('resolves and applies light and dark themes to the document root', () => {
    expect(resolveTheme('light')).toBe('light');
    expect(resolveTheme('dark')).toBe('dark');
    expect(['light', 'dark']).toContain(resolveTheme('system'));

    const appliedDark = applyThemeToDocument('dark');
    expect(appliedDark).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.dataset.theme).toBe('dark');

    const appliedLight = applyThemeToDocument('light');
    expect(appliedLight).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(document.documentElement.dataset.theme).toBe('light');
  });
});

describe('foundationDataPort, repositories, and scheduler helper exports', () => {
  it('creates an empty workspace snapshot with zero counts', () => {
    const snap = createEmptyWorkspaceSnapshot(new Date(Date.UTC(2027, 0, 15, 12, 0, 0)));
    expect(snap.dataset.hasImportedData).toBe(false);
    expect(snap.dataset.datasetVersion).toBeNull();
    expect(snap.dataset.totalLexemes).toBe(0);
    expect(snap.progress.dueCount).toBe(0);
    expect(snap.progress.learnedCount).toBe(0);
    expect(snap.progress.recentActivity).toHaveLength(7);
  });

  it('appends review logs and stores/reads generic settings in IndexedDB', async () => {
    const db = createTestDb();

    await setSetting(db, 'customFlag', { enabled: true });
    expect(await getSetting<{ enabled: boolean }>(db, 'customFlag')).toEqual({ enabled: true });
    expect(await getSetting(db, 'missingKey')).toBeUndefined();

    await appendReviewLog(db, {
      id: 'log-audit-1',
      lexemeId: 'lex-audit-1',
      reviewedAt: 1_750_000_000_000,
      rating: 'good',
      direction: 'ja-en',
      previousDueAt: 1_749_900_000_000,
      nextDueAt: 1_750_086_400_000,
    });

    const logs = await listReviewLogsForLexeme(db, 'lex-audit-1');
    expect(logs).toHaveLength(1);
    expect(logs[0]?.id).toBe('log-audit-1');

    db.close();
  });

  it('clamps ease, interval days, and normalizes review state cleanly', () => {
    expect(clampEase(0.5)).toBe(MIN_EASE);
    expect(clampEase(10)).toBe(MAX_EASE);
    expect(clampEase(Number.NaN)).toBe(DEFAULT_EASE);
    expect(clampEase(-2)).toBe(DEFAULT_EASE);
    expect(clampEase(2.345)).toBe(2.35);

    expect(clampIntervalDays(-5)).toBe(0);
    expect(clampIntervalDays(Number.POSITIVE_INFINITY)).toBe(0);
    expect(clampIntervalDays(99999)).toBe(MAX_INTERVAL_DAYS);
    expect(clampIntervalDays(3.46)).toBe(3.5);

    const normalized = normalizeReviewState('lex-norm', null, 1_750_000_000_000);
    expect(normalized).toEqual({
      lexemeId: 'lex-norm',
      status: 'new',
      dueAt: 1_750_000_000_000,
      intervalDays: 0,
      ease: DEFAULT_EASE,
      repetitions: 0,
      lapses: 0,
    });
  });
});
