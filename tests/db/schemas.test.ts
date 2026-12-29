import { describe, expect, it } from 'vitest';
import {
  catalogMetadataPayloadSchema,
  reviewLogSchema,
  reviewStateSchema,
} from '@/schemas/vocabulary';
import { SYNTHETIC_TEST_CATALOG_V1 } from '../fixtures/syntheticVocabularyFixture';

describe('Zod vocabulary domain schemas', () => {
  it('accepts a valid synthetic catalog metadata payload', () => {
    const parsed = catalogMetadataPayloadSchema.parse(SYNTHETIC_TEST_CATALOG_V1);
    expect(parsed.lexemes).toHaveLength(2);
    expect(parsed.levelAssignments).toHaveLength(3);
  });

  it('rejects missing provenance sourceIds on senses and readings', () => {
    const invalid = structuredClone(SYNTHETIC_TEST_CATALOG_V1);
    invalid.senses[0]!.sourceIds = [];

    const result = catalogMetadataPayloadSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('rejects broken primaryFormId and unknown lexemeId/sourceId references', () => {
    const brokenPrimary = structuredClone(SYNTHETIC_TEST_CATALOG_V1);
    brokenPrimary.lexemes[0]!.primaryFormId = 'form-does-not-exist';
    expect(catalogMetadataPayloadSchema.safeParse(brokenPrimary).success).toBe(false);

    const brokenLexemeRef = structuredClone(SYNTHETIC_TEST_CATALOG_V1);
    brokenLexemeRef.readings[0]!.lexemeId = 'lex-missing';
    expect(catalogMetadataPayloadSchema.safeParse(brokenLexemeRef).success).toBe(false);

    const brokenSourceRef = structuredClone(SYNTHETIC_TEST_CATALOG_V1);
    brokenSourceRef.examples[0]!.sourceId = 'src-missing';
    expect(catalogMetadataPayloadSchema.safeParse(brokenSourceRef).success).toBe(false);
  });

  it('rejects invalid review states and invalid review logs', () => {
    expect(
      reviewStateSchema.safeParse({
        lexemeId: 'lex-synthetic-1',
        status: 'learning',
        dueAt: -1,
        intervalDays: 1,
        ease: 2.5,
        repetitions: 1,
        lapses: 0,
      }).success,
    ).toBe(false);

    expect(
      reviewStateSchema.safeParse({
        lexemeId: 'lex-synthetic-1',
        status: 'learning',
        dueAt: 1000,
        intervalDays: 1,
        ease: 0,
        repetitions: 1,
        lapses: 0,
      }).success,
    ).toBe(false);

    expect(
      reviewLogSchema.safeParse({
        id: 'log-1',
        lexemeId: 'lex-synthetic-1',
        reviewedAt: 1000,
        rating: 'good',
        direction: 'ja-en',
        previousDueAt: 0,
        nextDueAt: 1000,
      }).success,
    ).toBe(true);
  });
});
