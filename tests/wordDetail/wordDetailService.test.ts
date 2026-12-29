import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { NihongoPathDatabase } from '@/db/nihongoDb';
import { saveReviewState } from '@/services/reviewRepository';
import { upsertCatalogMetadata } from '@/services/vocabularyRepository';
import { addLexemeToStudy, loadWordDetail, markLexemeKnown } from '@/services/wordDetailService';
import { SYNTHETIC_WORD_DETAIL_CATALOG } from '../fixtures/wordDetailFixtures';

const createdDbNames: string[] = [];

function createTestDb(): NihongoPathDatabase {
  const name = `nihongo-detail-svc-${Date.now()}-${Math.random().toString(16).slice(2)}`;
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

describe('wordDetailService', () => {
  it('loads multiple forms, readings, senses, verified mappings, examples, and hides unverified mappings in standard mode', async () => {
    const db = createTestDb();
    await upsertCatalogMetadata(db, SYNTHETIC_WORD_DETAIL_CATALOG);

    const standard = await loadWordDetail(db, 'lex-detail-multi');
    expect(standard.kind).toBe('ready');
    if (standard.kind === 'ready') {
      expect(standard.detail.alternateForms).toHaveLength(2);
      expect(standard.detail.readings).toHaveLength(2);
      expect(standard.detail.senses).toHaveLength(2);
      expect(standard.detail.levelAssignments).toHaveLength(2);
      expect(standard.detail.verifiedTextbookMappings).toHaveLength(1);
      expect(standard.detail.unverifiedTextbookMappings).toHaveLength(0);
      expect(standard.detail.hasUnverifiedContent).toBe(false);
    }

    const devMode = await loadWordDetail(db, 'lex-detail-multi', { includeUnverified: true });
    expect(devMode.kind).toBe('ready');
    if (devMode.kind === 'ready') {
      expect(devMode.detail.unverifiedTextbookMappings).toHaveLength(1);
      expect(devMode.detail.hasUnverifiedContent).toBe(true);
    }

    db.close();
  });

  it('blocks unverified entries in standard mode and allows clearly flagged dev inspection', async () => {
    const db = createTestDb();
    await upsertCatalogMetadata(db, SYNTHETIC_WORD_DETAIL_CATALOG);

    const hidden = await loadWordDetail(db, 'lex-detail-unverified');
    expect(hidden).toEqual({
      kind: 'unconfirmed',
      lexemeId: 'lex-detail-unverified',
      lexemeStatus: 'unverified',
    });

    const missing = await loadWordDetail(db, 'does-not-exist');
    expect(missing).toEqual({ kind: 'not_found' });

    const devPreview = await loadWordDetail(db, 'lex-detail-unverified', {
      includeUnverified: true,
    });
    expect(devPreview.kind).toBe('ready');
    if (devPreview.kind === 'ready') {
      expect(devPreview.detail.hasUnverifiedContent).toBe(true);
    }

    db.close();
  });

  it('supports addLexemeToStudy and markLexemeKnown without wiping existing repetitions', async () => {
    const db = createTestDb();
    await upsertCatalogMetadata(db, SYNTHETIC_WORD_DETAIL_CATALOG);

    const nowMs = 1_750_000_000_000;
    const added = await addLexemeToStudy(db, 'lex-detail-multi', nowMs);
    expect(added.status).toBe('learning');
    expect(added.dueAt).toBe(nowMs);

    // Existing 'review' state with repetitions must stay intact if addLexemeToStudy is called.
    await saveReviewState(db, {
      lexemeId: 'lex-detail-minimal',
      status: 'review',
      dueAt: nowMs + 50_000,
      intervalDays: 6,
      ease: 2.5,
      repetitions: 3,
      lapses: 0,
    });
    const preserved = await addLexemeToStudy(db, 'lex-detail-minimal', nowMs);
    expect(preserved.status).toBe('review');
    expect(preserved.repetitions).toBe(3);

    const known = await markLexemeKnown(db, 'lex-detail-multi', nowMs);
    expect(known.status).toBe('known');
    expect(known.intervalDays).toBeGreaterThanOrEqual(14);

    await expect(addLexemeToStudy(db, 'lex-detail-unverified')).rejects.toThrow(/unverified/i);

    db.close();
  });
});
