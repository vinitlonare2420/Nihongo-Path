import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { INITIAL_VOCABULARY_FILTERS } from '@/constants/studyOptions';
import { NihongoPathDatabase } from '@/db/nihongoDb';
import { saveReviewState } from '@/services/reviewRepository';
import { queryVocabularyBrowser } from '@/services/vocabularyBrowserService';
import { upsertCatalogMetadata } from '@/services/vocabularyRepository';
import { SYNTHETIC_BROWSER_CATALOG } from '../fixtures/browserFixtures';

const createdDbNames: string[] = [];

function createTestDb(): NihongoPathDatabase {
  const name = `nihongo-browser-svc-${Date.now()}-${Math.random().toString(16).slice(2)}`;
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

describe('queryVocabularyBrowser indexed queries', () => {
  it('returns datasetHasEntries=false when database is empty', async () => {
    const db = createTestDb();
    const res = await queryVocabularyBrowser(db, INITIAL_VOCABULARY_FILTERS);

    expect(res.datasetHasEntries).toBe(false);
    expect(res.totalMatched).toBe(0);
    expect(res.items).toEqual([]);

    db.close();
  });

  it('excludes unverified entries and searches across forms, kanji, kana, NFD, and English', async () => {
    const db = createTestDb();
    await upsertCatalogMetadata(db, SYNTHETIC_BROWSER_CATALOG);

    // Default query returns only the 3 verified entries (never lex-br-unverified).
    const allRes = await queryVocabularyBrowser(db, INITIAL_VOCABULARY_FILTERS);
    expect(allRes.datasetHasEntries).toBe(true);
    expect(allRes.totalMatched).toBe(3);
    expect(allRes.items.map((item) => item.lexemeId)).not.toContain('lex-br-unverified');

    // Kanji substring search
    const kanjiSearch = await queryVocabularyBrowser(db, {
      ...INITIAL_VOCABULARY_FILTERS,
      query: '漢字',
    });
    expect(kanjiSearch.items.map((item) => item.lexemeId)).toEqual(['lex-br-2']);

    // NFD kana reading search normalized to NFC ('か\u3099っこう' -> matches 'がっこうれい')
    const kanaNfdSearch = await queryVocabularyBrowser(db, {
      ...INITIAL_VOCABULARY_FILTERS,
      query: 'か\u3099っこう',
    });
    expect(kanaNfdSearch.items.map((item) => item.lexemeId)).toEqual(['lex-br-3']);

    // Case-insensitive English gloss search
    const enSearch = await queryVocabularyBrowser(db, {
      ...INITIAL_VOCABULARY_FILTERS,
      query: 'PRACTICE WRITING',
    });
    expect(enSearch.items.map((item) => item.lexemeId)).toEqual(['lex-br-2']);

    db.close();
  });

  it('filters by level (including source assignments), POS, topic, verified textbook, status, and paginates', async () => {
    const db = createTestDb();
    await upsertCatalogMetadata(db, SYNTHETIC_BROWSER_CATALOG);

    await saveReviewState(db, {
      lexemeId: 'lex-br-2',
      status: 'learning',
      dueAt: Date.now() + 1000,
      intervalDays: 1,
      ease: 2.5,
      repetitions: 1,
      lapses: 0,
    });

    // N5 filter returns lex-br-1, lex-br-3, AND lex-br-2 (because lex-br-2 has an N5 source assignment).
    const n5Res = await queryVocabularyBrowser(db, {
      ...INITIAL_VOCABULARY_FILTERS,
      level: 'N5',
    });
    expect(n5Res.totalMatched).toBe(3);
    const lex2 = n5Res.items.find((item) => item.lexemeId === 'lex-br-2');
    expect(lex2?.sourceLevels).toEqual(['N4', 'N5']);

    // Genki filter includes only verified mapping lex-br-1, excluding needs_review map-br-3.
    const genkiRes = await queryVocabularyBrowser(db, {
      ...INITIAL_VOCABULARY_FILTERS,
      textbook: 'Genki',
    });
    expect(genkiRes.items.map((item) => item.lexemeId)).toEqual(['lex-br-1']);

    // Learning status + verb POS + study-work topic
    const combinedRes = await queryVocabularyBrowser(db, {
      ...INITIAL_VOCABULARY_FILTERS,
      partOfSpeech: 'verb',
      topic: 'study-work',
      status: 'learning',
    });
    expect(combinedRes.items.map((item) => item.lexemeId)).toEqual(['lex-br-2']);

    // New status excludes lex-br-2 (which is 'learning').
    const newRes = await queryVocabularyBrowser(db, {
      ...INITIAL_VOCABULARY_FILTERS,
      status: 'new',
    });
    expect(newRes.items.map((item) => item.lexemeId).sort()).toEqual(['lex-br-1', 'lex-br-3']);

    // Pagination (pageSize=2, page=2)
    const page2 = await queryVocabularyBrowser(db, INITIAL_VOCABULARY_FILTERS, {
      page: 2,
      pageSize: 2,
    });
    expect(page2.totalPages).toBe(2);
    expect(page2.page).toBe(2);
    expect(page2.items).toHaveLength(1);

    db.close();
  });
});
