import type { CatalogMetadataPayload } from '@/types/vocabulary';

/**
 * TEST-ONLY SYNTHETIC FIXTURE.
 * Do NOT import into production code or present as real JLPT vocabulary.
 */
export const SYNTHETIC_TEST_CATALOG_V1: CatalogMetadataPayload = {
  datasetVersion: '0.0.1-test-synthetic',
  checksum: 'sha256-synthetic-v1',
  updatedAt: '2026-12-30T00:00:00.000Z',
  sources: [
    {
      id: 'src-synthetic-a',
      name: 'SYNTHETIC TEST SOURCE A',
      url: 'https://example.invalid/source-a',
      versionOrAccessDate: '2026-12-30',
      license: 'SYNTHETIC-TEST-ONLY',
      attributionText: 'Test-only fixture A — not real vocabulary.',
    },
    {
      id: 'src-synthetic-b',
      name: 'SYNTHETIC TEST SOURCE B',
      url: 'https://example.invalid/source-b',
      versionOrAccessDate: '2026-12-30',
      license: 'SYNTHETIC-TEST-ONLY',
      attributionText: 'Test-only fixture B — not real vocabulary.',
    },
  ],
  lexemes: [
    {
      id: 'lex-synthetic-1',
      primaryFormId: 'form-synthetic-1a',
      recommendedLevel: 'N5',
      topicIds: ['daily-life'],
      status: 'unverified',
      createdAt: '2026-12-30T00:00:00.000Z',
      updatedAt: '2026-12-30T00:00:00.000Z',
    },
    {
      id: 'lex-synthetic-2',
      primaryFormId: 'form-synthetic-2a',
      recommendedLevel: 'N4',
      topicIds: ['study-work'],
      status: 'needs_review',
      createdAt: '2026-12-30T00:00:00.000Z',
      updatedAt: '2026-12-30T00:00:00.000Z',
    },
  ],
  forms: [
    {
      id: 'form-synthetic-1a',
      lexemeId: 'lex-synthetic-1',
      text: '[SYNTHETIC-FORM-1]',
      script: 'mixed',
      isPrimary: true,
    },
    {
      id: 'form-synthetic-1b',
      lexemeId: 'lex-synthetic-1',
      text: '[SYNTHETIC-FORM-1-ALT]',
      script: 'hiragana',
      isPrimary: false,
    },
    {
      id: 'form-synthetic-2a',
      lexemeId: 'lex-synthetic-2',
      text: '[SYNTHETIC-FORM-2]',
      script: 'kanji',
      isPrimary: true,
    },
  ],
  readings: [
    {
      id: 'read-synthetic-1',
      lexemeId: 'lex-synthetic-1',
      text: '[SYNTHETIC-READING-1]',
      readingType: 'kana',
      sourceIds: ['src-synthetic-a'],
    },
    {
      id: 'read-synthetic-2',
      lexemeId: 'lex-synthetic-2',
      text: '[SYNTHETIC-READING-2]',
      readingType: 'kana',
      sourceIds: ['src-synthetic-a', 'src-synthetic-b'],
    },
  ],
  senses: [
    {
      id: 'sense-synthetic-1a',
      lexemeId: 'lex-synthetic-1',
      glosses: ['synthetic meaning one'],
      partOfSpeech: ['noun'],
      usageNote: 'Test-only note.',
      sourceIds: ['src-synthetic-a'],
    },
    {
      id: 'sense-synthetic-1b',
      lexemeId: 'lex-synthetic-1',
      glosses: ['synthetic secondary meaning'],
      partOfSpeech: ['expression'],
      sourceIds: ['src-synthetic-b'],
    },
    {
      id: 'sense-synthetic-2',
      lexemeId: 'lex-synthetic-2',
      glosses: ['synthetic n4 test entry'],
      partOfSpeech: ['verb'],
      sourceIds: ['src-synthetic-b'],
    },
  ],
  // Deliberately keeps conflicting source-specific level claims separate for lex-synthetic-1.
  levelAssignments: [
    {
      id: 'assign-synthetic-1a',
      lexemeId: 'lex-synthetic-1',
      level: 'N5',
      sourceId: 'src-synthetic-a',
      confidence: 'high',
    },
    {
      id: 'assign-synthetic-1b',
      lexemeId: 'lex-synthetic-1',
      level: 'N4',
      sourceId: 'src-synthetic-b',
      confidence: 'low',
      notes: 'Synthetic disagreement test case.',
    },
    {
      id: 'assign-synthetic-2',
      lexemeId: 'lex-synthetic-2',
      level: 'N4',
      sourceId: 'src-synthetic-b',
      confidence: 'medium',
    },
  ],
  textbookMappings: [
    {
      id: 'map-synthetic-1',
      lexemeId: 'lex-synthetic-1',
      textbook: 'Genki',
      edition: 'TEST-EDITION',
      volume: '1',
      lesson: 'TEST-L1',
      verificationSourceId: 'src-synthetic-a',
      status: 'needs_review',
    },
  ],
  examples: [
    {
      id: 'ex-synthetic-1',
      lexemeId: 'lex-synthetic-1',
      japanese: '[SYNTHETIC-EXAMPLE-JP]',
      reading: '[SYNTHETIC-EXAMPLE-READING]',
      english: '[SYNTHETIC-EXAMPLE-EN]',
      sourceId: 'src-synthetic-a',
      author: 'test-fixture',
      license: 'SYNTHETIC-TEST-ONLY',
      attribution: 'Test-only example sentence.',
    },
  ],
};
