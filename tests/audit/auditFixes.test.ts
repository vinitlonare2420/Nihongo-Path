import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { INITIAL_VOCABULARY_FILTERS } from '@/constants/studyOptions';
import { NihongoPathDatabase } from '@/db/nihongoDb';
import { sourceRecordSchema } from '@/schemas/vocabulary';
import { runImportPipeline } from '@/services/import/importPipeline';
import { queryVocabularyBrowser } from '@/services/vocabularyBrowserService';
import { upsertCatalogMetadata } from '@/services/vocabularyRepository';
import { addLexemeToStudy, markLexemeKnown } from '@/services/wordDetailService';
import { SYNTHETIC_BROWSER_CATALOG } from '../fixtures/browserFixtures';

const createdDbNames: string[] = [];

function createTestDb(): NihongoPathDatabase {
  const name = `nihongo-audit-fixes-${Date.now()}-${Math.random().toString(16).slice(2)}`;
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

describe('Step 1 audit regression fixes', () => {
  it('restricts sourceRecordSchema URLs to http: and https: protocols (C4)', () => {
    const base = {
      id: 'src-test',
      name: 'Test Dictionary',
      versionOrAccessDate: '2027-01-02',
      license: 'CC-BY-SA-4.0',
      attributionText: 'Synthetic test attribution',
    };

    expect(
      sourceRecordSchema.safeParse({ ...base, url: 'https://jmdict.example.jp' }).success,
    ).toBe(true);
    expect(sourceRecordSchema.safeParse({ ...base, url: 'http://jmdict.example.jp' }).success).toBe(
      true,
    );
    expect(sourceRecordSchema.safeParse({ ...base, url: 'javascript:alert(1)' }).success).toBe(
      false,
    );
    expect(
      sourceRecordSchema.safeParse({ ...base, url: 'data:text/html,<script>alert(1)</script>' })
        .success,
    ).toBe(false);
  });

  it('prevents over-broad substring matching on POS filter and handles NaN pagination (C1, C6)', async () => {
    const db = createTestDb();
    await upsertCatalogMetadata(db, {
      ...SYNTHETIC_BROWSER_CATALOG,
      lexemes: [
        ...SYNTHETIC_BROWSER_CATALOG.lexemes,
        {
          id: 'lex-audit-pronoun',
          primaryFormId: 'form-audit-pronoun',
          recommendedLevel: 'N5',
          topicIds: ['people'],
          status: 'verified',
          createdAt: '2027-01-02T00:00:00Z',
          updatedAt: '2027-01-02T00:00:00Z',
        },
      ],
      forms: [
        ...SYNTHETIC_BROWSER_CATALOG.forms,
        {
          id: 'form-audit-pronoun',
          lexemeId: 'lex-audit-pronoun',
          text: '私',
          script: 'kanji',
          isPrimary: true,
        },
      ],
      readings: [
        ...SYNTHETIC_BROWSER_CATALOG.readings,
        {
          id: 'read-audit-pronoun',
          lexemeId: 'lex-audit-pronoun',
          text: 'わたし',
          readingType: 'kana',
          sourceIds: ['src-browser-a'],
        },
      ],
      senses: [
        ...SYNTHETIC_BROWSER_CATALOG.senses,
        {
          id: 'sense-audit-pronoun',
          lexemeId: 'lex-audit-pronoun',
          glosses: ['I (synthetic)'],
          partOfSpeech: ['pronoun'],
          sourceIds: ['src-browser-a'],
        },
      ],
    });

    const nounResult = await queryVocabularyBrowser(db, {
      ...INITIAL_VOCABULARY_FILTERS,
      partOfSpeech: 'noun',
    });
    expect(nounResult.items.some((item) => item.lexemeId === 'lex-audit-pronoun')).toBe(false);

    // Non-finite pagination inputs fall back cleanly instead of returning empty slice(NaN, NaN).
    const nanPaged = await queryVocabularyBrowser(db, INITIAL_VOCABULARY_FILTERS, {
      page: Number.NaN,
      pageSize: Number.POSITIVE_INFINITY,
    });
    expect(nanPaged.page).toBe(1);
    expect(nanPaged.items.length).toBeGreaterThan(0);

    db.close();
  });

  it('prevents rejected records from polluting batch sourceMap and blocks duplicate child IDs (C2, C3)', () => {
    const validSource = {
      id: 'src-shared',
      name: 'Verified Synthetic Source',
      url: 'https://synthetic.test/source',
      versionOrAccessDate: '2027-01-02',
      license: 'CC-BY-SA-4.0',
      attributionText: 'Synthetic test attribution',
    };

    const result = runImportPipeline({
      datasetVersion: '1.0.0-audit',
      generatedAt: '2027-01-02T00:00:00Z',
      sources: [validSource],
      records: [
        // Record 0 is invalid (bad primaryFormId) and tries to overwrite src-shared with a placeholder.
        {
          lexeme: {
            id: 'lex-bad',
            primaryFormId: 'form-missing',
            recommendedLevel: 'N5',
            topicIds: [],
            status: 'verified',
            createdAt: '2027-01-02T00:00:00Z',
            updatedAt: '2027-01-02T00:00:00Z',
          },
          sources: [
            {
              ...validSource,
              name: 'PLACEHOLDER',
              license: 'TODO',
            },
          ],
          forms: [
            { id: 'form-bad-1', lexemeId: 'lex-bad', text: '悪', script: 'kanji', isPrimary: true },
          ],
          readings: [
            {
              id: 'read-bad-1',
              lexemeId: 'lex-bad',
              text: 'わる',
              readingType: 'kana',
              sourceIds: ['src-shared'],
            },
          ],
          senses: [
            {
              id: 'sense-bad-1',
              lexemeId: 'lex-bad',
              glosses: ['bad'],
              partOfSpeech: ['noun'],
              sourceIds: ['src-shared'],
            },
          ],
          levelAssignments: [],
          textbookMappings: [],
          examples: [],
        },
        // Record 1 is valid and references envelope src-shared — must still be accepted.
        {
          lexeme: {
            id: 'lex-ok',
            primaryFormId: 'form-ok-1',
            recommendedLevel: 'N5',
            topicIds: [],
            status: 'verified',
            createdAt: '2027-01-02T00:00:00Z',
            updatedAt: '2027-01-02T00:00:00Z',
          },
          sources: [],
          forms: [
            { id: 'form-ok-1', lexemeId: 'lex-ok', text: '良', script: 'kanji', isPrimary: true },
          ],
          readings: [
            {
              id: 'read-ok-1',
              lexemeId: 'lex-ok',
              text: 'よい',
              readingType: 'kana',
              sourceIds: ['src-shared'],
            },
          ],
          senses: [
            {
              id: 'sense-ok-1',
              lexemeId: 'lex-ok',
              glosses: ['good'],
              partOfSpeech: ['i-adjective'],
              sourceIds: ['src-shared'],
            },
          ],
          levelAssignments: [],
          textbookMappings: [],
          examples: [],
        },
        // Record 2 reuses child form id "form-ok-1" — must be rejected for duplicate child ID.
        {
          lexeme: {
            id: 'lex-dup-child',
            primaryFormId: 'form-ok-1',
            recommendedLevel: 'N5',
            topicIds: [],
            status: 'verified',
            createdAt: '2027-01-02T00:00:00Z',
            updatedAt: '2027-01-02T00:00:00Z',
          },
          sources: [],
          forms: [
            {
              id: 'form-ok-1',
              lexemeId: 'lex-dup-child',
              text: '善',
              script: 'kanji',
              isPrimary: true,
            },
          ],
          readings: [
            {
              id: 'read-dup-1',
              lexemeId: 'lex-dup-child',
              text: 'ぜん',
              readingType: 'kana',
              sourceIds: ['src-shared'],
            },
          ],
          senses: [
            {
              id: 'sense-dup-1',
              lexemeId: 'lex-dup-child',
              glosses: ['virtue'],
              partOfSpeech: ['noun'],
              sourceIds: ['src-shared'],
            },
          ],
          levelAssignments: [],
          textbookMappings: [],
          examples: [],
        },
      ],
    });

    expect(result.report.summary.acceptedCount).toBe(1);
    expect(result.catalog?.lexemes.map((l) => l.id)).toEqual(['lex-ok']);
    expect(result.catalog?.sources[0]?.name).toBe('Verified Synthetic Source');
    expect(result.report.summary.rejectedCount).toBe(2);
    expect(
      result.report.rejected.some(
        (r) =>
          r.lexemeId === 'lex-dup-child' && r.issues.some((i) => i.includes('Duplicate form id')),
      ),
    ).toBe(true);
  });

  it('trims lexemeId and persists study actions transactionally (C5)', async () => {
    const db = createTestDb();
    await upsertCatalogMetadata(db, SYNTHETIC_BROWSER_CATALOG);
    const targetId = SYNTHETIC_BROWSER_CATALOG.lexemes[0]!.id;

    const added = await addLexemeToStudy(db, `  ${targetId}  `, 1_750_000_000_000);
    expect(added.lexemeId).toBe(targetId);
    expect(added.status).toBe('learning');

    const known = await markLexemeKnown(db, `  ${targetId}  `, 1_750_000_000_000);
    expect(known.lexemeId).toBe(targetId);
    expect(known.status).toBe('known');

    db.close();
  });
});
