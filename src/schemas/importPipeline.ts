import { z } from 'zod';
import {
  assignmentConfidenceSchema,
  formScriptSchema,
  jlptLevelSchema,
  lexemeStatusSchema,
  readingTypeSchema,
  sourceRecordSchema,
  textbookMappingStatusSchema,
  textbookTitleSchema,
} from '@/schemas/vocabulary';

const nonEmptyString = z.string().trim().min(1);
const isoDateTimeString = z.string().datetime({ offset: true });

export const rawLexemeInputSchema = z.object({
  id: nonEmptyString,
  primaryFormId: nonEmptyString,
  recommendedLevel: jlptLevelSchema.nullable(),
  topicIds: z.array(nonEmptyString).default([]),
  status: lexemeStatusSchema,
  createdAt: isoDateTimeString.optional(),
  updatedAt: isoDateTimeString.optional(),
});

export const rawFormInputSchema = z.object({
  id: nonEmptyString,
  lexemeId: nonEmptyString.optional(),
  text: nonEmptyString,
  script: formScriptSchema,
  isPrimary: z.boolean(),
});

export const rawReadingInputSchema = z.object({
  id: nonEmptyString,
  lexemeId: nonEmptyString.optional(),
  text: nonEmptyString,
  readingType: readingTypeSchema,
  sourceIds: z.array(nonEmptyString).default([]),
});

export const rawSenseInputSchema = z.object({
  id: nonEmptyString,
  lexemeId: nonEmptyString.optional(),
  glosses: z.array(nonEmptyString).min(1),
  partOfSpeech: z.array(nonEmptyString).default([]),
  usageNote: nonEmptyString.optional(),
  sourceIds: z.array(nonEmptyString).default([]),
});

export const rawLevelAssignmentInputSchema = z.object({
  id: nonEmptyString,
  lexemeId: nonEmptyString.optional(),
  level: jlptLevelSchema,
  sourceId: nonEmptyString,
  confidence: assignmentConfidenceSchema,
  notes: nonEmptyString.optional(),
});

export const rawTextbookMappingInputSchema = z.object({
  id: nonEmptyString,
  lexemeId: nonEmptyString.optional(),
  textbook: textbookTitleSchema,
  edition: nonEmptyString,
  volume: nonEmptyString,
  lesson: nonEmptyString,
  section: nonEmptyString.optional(),
  verificationSourceId: nonEmptyString,
  status: textbookMappingStatusSchema,
});

export const rawExampleInputSchema = z.object({
  id: nonEmptyString,
  lexemeId: nonEmptyString.optional(),
  japanese: nonEmptyString,
  reading: nonEmptyString.optional(),
  english: nonEmptyString,
  sourceId: nonEmptyString,
  author: nonEmptyString.optional(),
  license: nonEmptyString.optional(),
  attribution: nonEmptyString.optional(),
});

export const rawImportRecordSchema = z.object({
  lexeme: rawLexemeInputSchema,
  forms: z.array(rawFormInputSchema).min(1),
  readings: z.array(rawReadingInputSchema).default([]),
  senses: z.array(rawSenseInputSchema).min(1),
  levelAssignments: z.array(rawLevelAssignmentInputSchema).default([]),
  textbookMappings: z.array(rawTextbookMappingInputSchema).default([]),
  examples: z.array(rawExampleInputSchema).default([]),
  sources: z.array(sourceRecordSchema).default([]),
});

export const rawImportBatchEnvelopeSchema = z.object({
  datasetVersion: nonEmptyString,
  generatedAt: isoDateTimeString,
  sources: z.array(sourceRecordSchema).default([]),
  records: z.array(z.unknown()),
});

export type RawImportRecord = z.infer<typeof rawImportRecordSchema>;
export type RawImportBatchInput = {
  datasetVersion: string;
  generatedAt: string;
  sources?: z.infer<typeof sourceRecordSchema>[];
  records: unknown[];
};
