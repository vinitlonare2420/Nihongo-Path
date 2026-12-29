import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { initializeEmptyStarterDataset } from '@/data/starterDataset';
import { NihongoPathDatabase } from '@/db/nihongoDb';
import { importVocabularyBatch, runImportPipeline } from '@/services/import/importPipeline';
import { listReviewLogsForLexeme, recordReviewEvent } from '@/services/reviewRepository';
import { getDatasetStatus, getLexemeBundle } from '@/services/vocabularyRepository';
import {
  SYNTHETIC_NFD_UNICODE_BATCH,
  SYNTHETIC_QUALITY_ISSUES_BATCH,
  SYNTHETIC_VALID_BATCH,
} from '../fixtures/importFixtures';

const createdDbNames: string[] = [];

function createTestDb(): NihongoPathDatabase {
  const name = `nihongo-import-${Date.now()}-${Math.random().toString(16).slice(2)}`;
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

describe('Vocabulary import and data-quality pipeline', () => {
  it('initializes an empty starter dataset with zero fabricated records', async () => {
    const db = createTestDb();
    const result = await initializeEmptyStarterDataset(db);

    expect(result.report.datasetVersion).toBe('0.0.0-empty');
    expect(result.report.summary.totalRecords).toBe(0);
    expect(result.report.summary.acceptedCount).toBe(0);
    expect(result.persistence?.applied).toBe(true);

    const status = await getDatasetStatus(db);
    expect(status.hasImportedData).toBe(false);
    expect(status.totalLexemes).toBe(0);
    expect(status.datasetVersion).toBe('0.0.0-empty');

    db.close();
  });

  it('preserves source-specific N5/N4 assignments and flags level disagreements', async () => {
    const db = createTestDb();
    const result = await importVocabularyBatch(db, SYNTHETIC_VALID_BATCH);

    expect(result.report.summary.acceptedCount).toBe(1);
    expect(result.report.summary.rejectedCount).toBe(0);
    expect(result.report.conflicts.some((c) => c.conflictType === 'level')).toBe(true);
    expect(result.report.needsReview[0]?.reasons).toContain('level-disagreement');

    const bundle = await getLexemeBundle(db, 'lex-imp-1');
    expect(bundle?.levelAssignments.map((a) => a.level).sort()).toEqual(['N4', 'N5']);

    db.close();
  });

  it('normalizes NFD Japanese inputs to NFC while preserving spelling traces', () => {
    const { report, catalog } = runImportPipeline(SYNTHETIC_NFD_UNICODE_BATCH);

    expect(report.summary.acceptedCount).toBe(1);
    expect(report.summary.nfcNormalizedCount).toBe(2);
    expect(report.accepted[0]?.nfcNormalizedFields).toHaveLength(2);
    expect(report.accepted[0]?.nfcNormalizedFields[0]?.original).toBe('か\u3099くせい');
    expect(report.accepted[0]?.nfcNormalizedFields[0]?.normalized).toBe('がくせい');
    expect(catalog?.forms[0]?.text).toBe('がくせい');
    expect(catalog?.readings[0]?.text).toBe('がくせい');
  });

  it('reports malformed records, missing provenance, textbook policy violations, duplicates, and conflicts', () => {
    const { report } = runImportPipeline(SYNTHETIC_QUALITY_ISSUES_BATCH);

    expect(report.summary.totalRecords).toBe(7);
    expect(report.summary.rejectedCount).toBe(3);
    expect(report.summary.acceptedCount).toBe(4);
    expect(report.summary.missingProvenanceCount).toBe(1);
    expect(report.summary.duplicateCount).toBe(1);

    expect(report.rejected.map((item) => item.category)).toEqual([
      'schema',
      'provenance',
      'textbook-policy',
    ]);
    expect(report.missingProvenance[0]?.lexemeId).toBe('lex-missing-prov');

    expect(report.duplicates).toEqual([
      expect.objectContaining({
        lexemeId: 'lex-dup-a',
        matchedLexemeId: 'lex-base-a',
        reason: 'same-form-reading-gloss',
      }),
    ]);

    expect(report.conflicts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          lexemeId: 'lex-conflict-reading',
          conflictingLexemeId: 'lex-base-a',
          conflictType: 'reading',
        }),
        expect.objectContaining({
          lexemeId: 'lex-conflict-meaning',
          conflictingLexemeId: 'lex-base-a',
          conflictType: 'meaning',
        }),
      ]),
    );

    const needsReviewIds = report.needsReview.map((item) => item.lexemeId);
    expect(needsReviewIds).toEqual(
      expect.arrayContaining(['lex-dup-a', 'lex-conflict-reading', 'lex-conflict-meaning']),
    );
  });

  it('performs idempotent repeat imports and preserves review history across version updates', async () => {
    const db = createTestDb();

    const first = await importVocabularyBatch(db, SYNTHETIC_VALID_BATCH);
    expect(first.persistence?.applied).toBe(true);
    expect(first.persistence?.isRepeatImport).toBe(false);

    const nowMs = new Date(2026, 11, 30, 9, 0, 0).getTime();
    await recordReviewEvent(
      db,
      {
        lexemeId: 'lex-imp-1',
        status: 'review',
        dueAt: nowMs + 86_400_000,
        intervalDays: 1,
        ease: 2.5,
        repetitions: 1,
        lapses: 0,
        lastReviewedAt: nowMs,
        lastRating: 'good',
      },
      {
        id: 'log-imp-1',
        lexemeId: 'lex-imp-1',
        reviewedAt: nowMs,
        rating: 'good',
        direction: 'en-ja',
        previousDueAt: nowMs,
        nextDueAt: nowMs + 86_400_000,
      },
    );

    // Repeat exact same version/content: skipped cleanly without modifying review state.
    const repeat = await importVocabularyBatch(db, SYNTHETIC_VALID_BATCH);
    expect(repeat.persistence?.isRepeatImport).toBe(true);
    expect(repeat.persistence?.skippedWrite).toBe(true);
    expect(repeat.persistence?.applied).toBe(false);

    // Update catalog to a new version: applies metadata update while preserving review history.
    const nextBatch = structuredClone(SYNTHETIC_VALID_BATCH);
    nextBatch.datasetVersion = '0.2.0-test-synthetic';
    nextBatch.generatedAt = '2026-12-30T01:00:00.000Z';
    (nextBatch.records[0] as { senses: Array<{ glosses: string[] }> }).senses[0]!.glosses = [
      'updated synthetic verified meaning',
    ];

    const updated = await importVocabularyBatch(db, nextBatch);
    expect(updated.persistence?.applied).toBe(true);
    expect(updated.persistence?.isRepeatImport).toBe(false);

    const status = await getDatasetStatus(db);
    expect(status.datasetVersion).toBe('0.2.0-test-synthetic');
    expect((await getLexemeBundle(db, 'lex-imp-1'))?.senses[0]?.glosses).toEqual([
      'updated synthetic verified meaning',
    ]);
    expect((await db.reviewStates.get('lex-imp-1'))?.repetitions).toBe(1);
    expect(await listReviewLogsForLexeme(db, 'lex-imp-1')).toHaveLength(1);

    db.close();
  });
});
