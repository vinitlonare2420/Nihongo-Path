import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { NihongoPathDatabase } from '@/db/nihongoDb';
import { createDexieDataPort } from '@/services/dexieDataPort';
import {
  getProgressSnapshot,
  listDueReviewStates,
  listReviewLogsForLexeme,
  recordReviewEvent,
} from '@/services/reviewRepository';
import { loadPreferencesFromDb, savePreferencesToDb } from '@/services/settingsRepository';
import {
  getDatasetStatus,
  getLexemeBundle,
  listLexemesByLevel,
  upsertCatalogMetadata,
} from '@/services/vocabularyRepository';
import { SYNTHETIC_TEST_CATALOG_V1 } from '../fixtures/syntheticVocabularyFixture';

const createdDbNames: string[] = [];

function createTestDb(): NihongoPathDatabase {
  const name = `nihongo-repo-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  createdDbNames.push(name);
  return new NihongoPathDatabase(name);
}

afterEach(async () => {
  while (createdDbNames.length > 0) {
    const name = createdDbNames.pop();
    if (name) {
      await Dexie.delete(name);
    }
  }
});

describe('Dexie repositories and non-destructive metadata updates', () => {
  it('upserts synthetic catalog data and hydrates separate concepts cleanly', async () => {
    const db = createTestDb();
    await upsertCatalogMetadata(db, SYNTHETIC_TEST_CATALOG_V1);

    const status = await getDatasetStatus(db);
    expect(status).toEqual({
      hasImportedData: true,
      datasetVersion: '0.0.1-test-synthetic',
      totalLexemes: 2,
      n5Count: 1,
      n4Count: 1,
    });

    const bundle = await getLexemeBundle(db, 'lex-synthetic-1');
    expect(bundle).not.toBeNull();
    expect(bundle?.forms).toHaveLength(2);
    expect(bundle?.senses).toHaveLength(2);
    // Preserves source-specific N5 vs N4 disagreement without flattening.
    expect(bundle?.levelAssignments.map((a) => a.level).sort()).toEqual(['N4', 'N5']);
    expect(bundle?.textbookMappings).toHaveLength(1);
    expect(bundle?.examples).toHaveLength(1);
    expect(bundle?.sources).toHaveLength(2);

    expect(await listLexemesByLevel(db, 'N5')).toHaveLength(1);
    expect(await listLexemesByLevel(db, 'N4')).toHaveLength(1);
    expect(await listLexemesByLevel(db, 'ALL')).toHaveLength(2);

    db.close();
  });

  it('never overwrites reviewStates or reviewLogs when catalog metadata updates', async () => {
    const db = createTestDb();
    await upsertCatalogMetadata(db, SYNTHETIC_TEST_CATALOG_V1);

    const nowMs = new Date(2026, 11, 30, 12, 0, 0).getTime();
    await recordReviewEvent(
      db,
      {
        lexemeId: 'lex-synthetic-1',
        status: 'known',
        dueAt: nowMs - 1000,
        intervalDays: 10,
        ease: 2.6,
        repetitions: 4,
        lapses: 0,
        lastReviewedAt: nowMs,
        lastRating: 'easy',
      },
      {
        id: 'log-synthetic-1',
        lexemeId: 'lex-synthetic-1',
        reviewedAt: nowMs,
        rating: 'easy',
        direction: 'ja-en',
        previousDueAt: nowMs - 10_000,
        nextDueAt: nowMs - 1000,
      },
    );

    const updatedCatalog = structuredClone(SYNTHETIC_TEST_CATALOG_V1);
    updatedCatalog.datasetVersion = '0.0.2-test-synthetic';
    updatedCatalog.updatedAt = '2026-12-30T01:00:00.000Z';
    updatedCatalog.senses[0]!.glosses = ['updated synthetic meaning one'];

    await upsertCatalogMetadata(db, updatedCatalog);

    expect((await getDatasetStatus(db)).datasetVersion).toBe('0.0.2-test-synthetic');
    expect((await getLexemeBundle(db, 'lex-synthetic-1'))?.senses[0]?.glosses).toEqual([
      'updated synthetic meaning one',
    ]);

    const dueStates = await listDueReviewStates(db, nowMs);
    expect(dueStates).toHaveLength(1);
    expect(dueStates[0]?.status).toBe('known');
    expect(dueStates[0]?.repetitions).toBe(4);

    const logs = await listReviewLogsForLexeme(db, 'lex-synthetic-1');
    expect(logs).toHaveLength(1);
    expect(logs[0]?.rating).toBe('easy');

    const progress = await getProgressSnapshot(db, nowMs);
    expect(progress.learnedCount).toBe(1);
    expect(progress.n5LearnedCount).toBe(1);
    expect(progress.newCount).toBe(1);
    expect(progress.dueCount).toBe(1);
    expect(progress.todayReviewedCount).toBe(1);
    expect(progress.todayNewCount).toBe(1);
    expect(progress.streakDays).toBe(1);

    db.close();
  });

  it('persists normalized preferences and exposes FoundationDataPort', async () => {
    const db = createTestDb();
    await savePreferencesToDb(db, {
      dailyNewWordTarget: 999,
      defaultLevel: 'N4',
      cardDirection: 'en-ja',
      theme: 'dark',
      furigana: 'on-reveal',
    });

    const loaded = await loadPreferencesFromDb(db);
    expect(loaded).toEqual({
      dailyNewWordTarget: 50,
      defaultLevel: 'N4',
      cardDirection: 'en-ja',
      theme: 'dark',
      furigana: 'on-reveal',
    });

    const port = createDexieDataPort(db);
    expect(port.backendKind).toBe('dexie-indexeddb');
    expect((await port.getWorkspaceSnapshot()).dataset.hasImportedData).toBe(false);
    expect((await port.loadPreferences()).defaultLevel).toBe('N4');

    db.close();
  });
});
