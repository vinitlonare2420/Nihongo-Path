import { z } from 'zod';

const nonEmptyString = z.string().trim().min(1);
const isoDateTimeString = z.string().datetime({ offset: true });

export const jlptLevelSchema = z.enum(['N5', 'N4']);
export const lexemeStatusSchema = z.enum(['verified', 'needs_review', 'unverified', 'rejected']);
export const formScriptSchema = z.enum(['kanji', 'hiragana', 'katakana', 'mixed']);
export const readingTypeSchema = z.enum(['kana', 'romaji']);
export const assignmentConfidenceSchema = z.enum(['high', 'medium', 'low']);
export const textbookTitleSchema = z.enum(['Genki', 'Minna no Nihongo']);
export const textbookMappingStatusSchema = z.enum(['verified', 'needs_review']);
export const reviewStatusSchema = z.enum(['new', 'learning', 'review', 'known', 'suspended']);
export const reviewRatingSchema = z.enum(['again', 'hard', 'good', 'easy']);
export const cardDirectionSchema = z.enum(['ja-en', 'en-ja']);

export const lexemeSchema = z.object({
  id: nonEmptyString,
  primaryFormId: nonEmptyString,
  recommendedLevel: jlptLevelSchema.nullable(),
  topicIds: z.array(nonEmptyString),
  status: lexemeStatusSchema,
  createdAt: isoDateTimeString,
  updatedAt: isoDateTimeString,
});

export const formSchema = z.object({
  id: nonEmptyString,
  lexemeId: nonEmptyString,
  text: nonEmptyString,
  script: formScriptSchema,
  isPrimary: z.boolean(),
});

export const readingSchema = z.object({
  id: nonEmptyString,
  lexemeId: nonEmptyString,
  text: nonEmptyString,
  readingType: readingTypeSchema,
  sourceIds: z.array(nonEmptyString).min(1),
});

export const senseSchema = z.object({
  id: nonEmptyString,
  lexemeId: nonEmptyString,
  glosses: z.array(nonEmptyString).min(1),
  partOfSpeech: z.array(nonEmptyString),
  usageNote: nonEmptyString.optional(),
  sourceIds: z.array(nonEmptyString).min(1),
});

export const levelAssignmentSchema = z.object({
  id: nonEmptyString,
  lexemeId: nonEmptyString,
  level: jlptLevelSchema,
  sourceId: nonEmptyString,
  confidence: assignmentConfidenceSchema,
  notes: nonEmptyString.optional(),
});

export const textbookMappingSchema = z.object({
  id: nonEmptyString,
  lexemeId: nonEmptyString,
  textbook: textbookTitleSchema,
  edition: nonEmptyString,
  volume: nonEmptyString,
  lesson: nonEmptyString,
  section: nonEmptyString.optional(),
  verificationSourceId: nonEmptyString,
  status: textbookMappingStatusSchema,
});

export const exampleSchema = z.object({
  id: nonEmptyString,
  lexemeId: nonEmptyString,
  japanese: nonEmptyString,
  reading: nonEmptyString.optional(),
  english: nonEmptyString,
  sourceId: nonEmptyString,
  author: nonEmptyString.optional(),
  license: nonEmptyString,
  attribution: nonEmptyString,
});

export const sourceRecordSchema = z.object({
  id: nonEmptyString,
  name: nonEmptyString,
  url: z
    .string()
    .url()
    .refine(
      (rawUrl) => {
        try {
          const protocol = new URL(rawUrl).protocol;
          return protocol === 'https:' || protocol === 'http:';
        } catch {
          return false;
        }
      },
      { message: 'Source URL must use http: or https: protocol.' },
    ),
  versionOrAccessDate: nonEmptyString,
  license: nonEmptyString,
  attributionText: nonEmptyString,
  transformationNotes: nonEmptyString.optional(),
});

export const reviewStateSchema = z.object({
  lexemeId: nonEmptyString,
  status: reviewStatusSchema,
  dueAt: z.number().finite().nonnegative(),
  intervalDays: z.number().finite().nonnegative(),
  ease: z.number().finite().positive(),
  repetitions: z.number().int().nonnegative(),
  lapses: z.number().int().nonnegative(),
  lastReviewedAt: z.number().finite().nonnegative().optional(),
  lastRating: reviewRatingSchema.optional(),
});

export const reviewLogSchema = z.object({
  id: nonEmptyString,
  lexemeId: nonEmptyString,
  reviewedAt: z.number().finite().nonnegative(),
  rating: reviewRatingSchema,
  direction: cardDirectionSchema,
  previousDueAt: z.number().finite().nonnegative(),
  nextDueAt: z.number().finite().nonnegative(),
});

export const settingRecordSchema = z.object({
  key: nonEmptyString,
  value: z.unknown(),
});

export const datasetMetaRecordSchema = z.object({
  key: nonEmptyString,
  value: z.string(),
});

export const catalogMetadataPayloadSchema = z
  .object({
    datasetVersion: nonEmptyString,
    checksum: nonEmptyString.optional(),
    updatedAt: isoDateTimeString,
    sources: z.array(sourceRecordSchema),
    lexemes: z.array(lexemeSchema),
    forms: z.array(formSchema),
    readings: z.array(readingSchema),
    senses: z.array(senseSchema),
    levelAssignments: z.array(levelAssignmentSchema),
    textbookMappings: z.array(textbookMappingSchema),
    examples: z.array(exampleSchema),
  })
  .superRefine((payload, ctx) => {
    const lexemeIds = new Set(payload.lexemes.map((lexeme) => lexeme.id));
    const formIds = new Set(payload.forms.map((form) => form.id));
    const sourceIds = new Set(payload.sources.map((source) => source.id));

    for (const lexeme of payload.lexemes) {
      if (!formIds.has(lexeme.primaryFormId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Lexeme "${lexeme.id}" references missing primaryFormId "${lexeme.primaryFormId}".`,
          path: ['lexemes'],
        });
      }
    }

    const checkLexemeRef = (
      items: ReadonlyArray<{ id: string; lexemeId: string }>,
      key: string,
    ) => {
      for (const item of items) {
        if (!lexemeIds.has(item.lexemeId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `${key} "${item.id}" references unknown lexemeId "${item.lexemeId}".`,
            path: [key],
          });
        }
      }
    };

    checkLexemeRef(payload.forms, 'forms');
    checkLexemeRef(payload.readings, 'readings');
    checkLexemeRef(payload.senses, 'senses');
    checkLexemeRef(payload.levelAssignments, 'levelAssignments');
    checkLexemeRef(payload.textbookMappings, 'textbookMappings');
    checkLexemeRef(payload.examples, 'examples');

    for (const reading of payload.readings) {
      for (const sourceId of reading.sourceIds) {
        if (!sourceIds.has(sourceId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Reading "${reading.id}" references unknown sourceId "${sourceId}".`,
            path: ['readings'],
          });
        }
      }
    }

    for (const sense of payload.senses) {
      for (const sourceId of sense.sourceIds) {
        if (!sourceIds.has(sourceId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Sense "${sense.id}" references unknown sourceId "${sourceId}".`,
            path: ['senses'],
          });
        }
      }
    }

    for (const assignment of payload.levelAssignments) {
      if (!sourceIds.has(assignment.sourceId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `LevelAssignment "${assignment.id}" references unknown sourceId "${assignment.sourceId}".`,
          path: ['levelAssignments'],
        });
      }
    }

    for (const mapping of payload.textbookMappings) {
      if (!sourceIds.has(mapping.verificationSourceId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `TextbookMapping "${mapping.id}" references unknown verificationSourceId "${mapping.verificationSourceId}".`,
          path: ['textbookMappings'],
        });
      }
    }

    for (const example of payload.examples) {
      if (!sourceIds.has(example.sourceId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Example "${example.id}" references unknown sourceId "${example.sourceId}".`,
          path: ['examples'],
        });
      }
    }
  });
