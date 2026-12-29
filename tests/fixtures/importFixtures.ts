import type { RawImportBatchInput } from '@/schemas/importPipeline';

/**
 * TEST-ONLY synthetic fixtures covering Phase 3 import validation, NFC normalization,
 * provenance/license enforcement, duplicates, and reading/meaning/level conflicts.
 */
export const SYNTHETIC_VALID_BATCH: RawImportBatchInput = {
  datasetVersion: '0.1.0-test-synthetic',
  generatedAt: '2026-12-30T00:00:00.000Z',
  sources: [
    {
      id: 'src-test-dict',
      name: 'SYNTHETIC TEST DICTIONARY',
      url: 'https://example.invalid/dict',
      versionOrAccessDate: '2026-12-30',
      license: 'CC-BY-4.0-TEST-ONLY',
      attributionText: 'Synthetic test attribution only.',
    },
    {
      id: 'src-test-list-a',
      name: 'SYNTHETIC TEST LIST A',
      url: 'https://example.invalid/list-a',
      versionOrAccessDate: '2026-12-30',
      license: 'CC-BY-4.0-TEST-ONLY',
      attributionText: 'Synthetic test list A.',
    },
    {
      id: 'src-test-list-b',
      name: 'SYNTHETIC TEST LIST B',
      url: 'https://example.invalid/list-b',
      versionOrAccessDate: '2026-12-30',
      license: 'CC-BY-4.0-TEST-ONLY',
      attributionText: 'Synthetic test list B.',
    },
  ],
  records: [
    {
      lexeme: {
        id: 'lex-imp-1',
        primaryFormId: 'form-imp-1',
        recommendedLevel: 'N5',
        topicIds: ['daily-life'],
        status: 'verified',
      },
      forms: [
        {
          id: 'form-imp-1',
          text: '[SYN-IMP-1]',
          script: 'kanji',
          isPrimary: true,
        },
      ],
      readings: [
        {
          id: 'read-imp-1',
          text: '[syn-reading-1]',
          readingType: 'kana',
          sourceIds: ['src-test-dict'],
        },
      ],
      senses: [
        {
          id: 'sense-imp-1',
          glosses: ['synthetic verified meaning'],
          partOfSpeech: ['noun'],
          sourceIds: ['src-test-dict'],
        },
      ],
      levelAssignments: [
        {
          id: 'assign-imp-1a',
          level: 'N5',
          sourceId: 'src-test-list-a',
          confidence: 'high',
        },
        {
          id: 'assign-imp-1b',
          level: 'N4',
          sourceId: 'src-test-list-b',
          confidence: 'low',
        },
      ],
      textbookMappings: [],
      examples: [],
    },
  ],
};

export const SYNTHETIC_NFD_UNICODE_BATCH: RawImportBatchInput = {
  datasetVersion: '0.1.1-test-nfc',
  generatedAt: '2026-12-30T00:10:00.000Z',
  sources: SYNTHETIC_VALID_BATCH.sources,
  records: [
    {
      lexeme: {
        id: 'lex-nfc-1',
        primaryFormId: 'form-nfc-1',
        recommendedLevel: 'N5',
        topicIds: ['daily-life'],
        status: 'verified',
      },
      forms: [
        {
          id: 'form-nfc-1',
          // NFD decomposed kana ('か' + combining dakuten '\u3099')
          text: 'か\u3099くせい',
          script: 'hiragana',
          isPrimary: true,
        },
      ],
      readings: [
        {
          id: 'read-nfc-1',
          text: 'か\u3099くせい',
          readingType: 'kana',
          sourceIds: ['src-test-dict'],
        },
      ],
      senses: [
        {
          id: 'sense-nfc-1',
          glosses: ['synthetic nfc normalization test'],
          partOfSpeech: ['noun'],
          sourceIds: ['src-test-dict'],
        },
      ],
      levelAssignments: [],
      textbookMappings: [],
      examples: [],
    },
  ],
};

export const SYNTHETIC_QUALITY_ISSUES_BATCH: RawImportBatchInput = {
  datasetVersion: '0.1.2-test-quality',
  generatedAt: '2026-12-30T00:20:00.000Z',
  sources: [
    ...(SYNTHETIC_VALID_BATCH.sources ?? []),
    {
      id: 'source-placeholder',
      name: 'REPLACE WITH VERIFIED SOURCE',
      url: 'https://example.org',
      versionOrAccessDate: 'YYYY-MM-DD',
      license: 'REVIEW REQUIRED',
      attributionText: 'REPLACE',
    },
  ],
  records: [
    // 0: Malformed record (empty forms & empty glosses)
    {
      lexeme: {
        id: 'lex-bad-schema',
        primaryFormId: 'missing',
        recommendedLevel: 'N5',
        topicIds: [],
        status: 'verified',
      },
      forms: [],
      senses: [],
    },
    // 1: Missing provenance (empty sourceIds on sense)
    {
      lexeme: {
        id: 'lex-missing-prov',
        primaryFormId: 'form-mp-1',
        recommendedLevel: 'N5',
        topicIds: [],
        status: 'unverified',
      },
      forms: [{ id: 'form-mp-1', text: '[SYN-MP]', script: 'hiragana', isPrimary: true }],
      readings: [{ id: 'read-mp-1', text: '[syn]', readingType: 'kana', sourceIds: [] }],
      senses: [{ id: 'sense-mp-1', glosses: ['missing source'], partOfSpeech: [], sourceIds: [] }],
    },
    // 2: Unverified textbook placeholder source (rejected by textbook-policy)
    {
      lexeme: {
        id: 'lex-bad-textbook',
        primaryFormId: 'form-tb-1',
        recommendedLevel: 'N5',
        topicIds: [],
        status: 'verified',
      },
      forms: [{ id: 'form-tb-1', text: '[SYN-TB]', script: 'hiragana', isPrimary: true }],
      readings: [
        { id: 'read-tb-1', text: '[syn-tb]', readingType: 'kana', sourceIds: ['src-test-dict'] },
      ],
      senses: [
        {
          id: 'sense-tb-1',
          glosses: ['textbook policy check'],
          partOfSpeech: ['noun'],
          sourceIds: ['src-test-dict'],
        },
      ],
      textbookMappings: [
        {
          id: 'map-bad-1',
          textbook: 'Genki',
          edition: '3rd',
          volume: '1',
          lesson: '1',
          verificationSourceId: 'source-placeholder',
          status: 'verified',
        },
      ],
    },
    // 3: Accepted base record for duplicate & conflict checks
    {
      lexeme: {
        id: 'lex-base-a',
        primaryFormId: 'form-base-a',
        recommendedLevel: 'N5',
        topicIds: [],
        status: 'verified',
      },
      forms: [{ id: 'form-base-a', text: '[SYN-HOMO]', script: 'kanji', isPrimary: true }],
      readings: [
        { id: 'read-base-a', text: 'あさ', readingType: 'kana', sourceIds: ['src-test-dict'] },
      ],
      senses: [
        {
          id: 'sense-base-a',
          glosses: ['synthetic morning'],
          partOfSpeech: ['noun'],
          sourceIds: ['src-test-dict'],
        },
      ],
    },
    // 4: Likely duplicate (same form + reading + gloss as lex-base-a)
    {
      lexeme: {
        id: 'lex-dup-a',
        primaryFormId: 'form-dup-a',
        recommendedLevel: 'N5',
        topicIds: [],
        status: 'needs_review',
      },
      forms: [{ id: 'form-dup-a', text: '[SYN-HOMO]', script: 'kanji', isPrimary: true }],
      readings: [
        { id: 'read-dup-a', text: 'あさ', readingType: 'kana', sourceIds: ['src-test-dict'] },
      ],
      senses: [
        {
          id: 'sense-dup-a',
          glosses: ['Synthetic Morning'],
          partOfSpeech: ['noun'],
          sourceIds: ['src-test-dict'],
        },
      ],
    },
    // 5: Conflicting reading (same written form, distinct reading)
    {
      lexeme: {
        id: 'lex-conflict-reading',
        primaryFormId: 'form-cr-1',
        recommendedLevel: 'N4',
        topicIds: [],
        status: 'verified',
      },
      forms: [{ id: 'form-cr-1', text: '[SYN-HOMO]', script: 'kanji', isPrimary: true }],
      readings: [
        { id: 'read-cr-1', text: 'ちょう', readingType: 'kana', sourceIds: ['src-test-dict'] },
      ],
      senses: [
        {
          id: 'sense-cr-1',
          glosses: ['synthetic dynasty'],
          partOfSpeech: ['noun'],
          sourceIds: ['src-test-dict'],
        },
      ],
    },
    // 6: Conflicting meaning (same written form + same reading, disjoint glosses)
    {
      lexeme: {
        id: 'lex-conflict-meaning',
        primaryFormId: 'form-cm-1',
        recommendedLevel: 'N4',
        topicIds: [],
        status: 'verified',
      },
      forms: [{ id: 'form-cm-1', text: '[SYN-HOMO]', script: 'kanji', isPrimary: true }],
      readings: [
        { id: 'read-cm-1', text: 'あさ', readingType: 'kana', sourceIds: ['src-test-dict'] },
      ],
      senses: [
        {
          id: 'sense-cm-1',
          glosses: ['synthetic linen fiber'],
          partOfSpeech: ['noun'],
          sourceIds: ['src-test-dict'],
        },
      ],
    },
  ],
};
