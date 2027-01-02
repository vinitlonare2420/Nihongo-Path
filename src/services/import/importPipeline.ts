import type { NihongoPathDatabase } from '@/db/nihongoDb';
import {
  rawImportBatchEnvelopeSchema,
  rawImportRecordSchema,
  type RawImportBatchInput,
} from '@/schemas/importPipeline';
import { catalogMetadataPayloadSchema } from '@/schemas/vocabulary';
import {
  computeDeterministicChecksum,
  normalizeEnglishGlossForComparison,
  normalizeJapaneseForComparison,
  normalizeToNfc,
} from '@/services/import/unicode';
import { upsertCatalogMetadata, type CatalogUpsertResult } from '@/services/vocabularyRepository';
import type {
  CatalogMetadataPayload,
  Example,
  Form,
  LevelAssignment,
  Lexeme,
  Reading,
  Sense,
  SourceRecord,
  TextbookMapping,
} from '@/types/vocabulary';

export type RejectionCategory =
  'schema' | 'provenance' | 'license' | 'textbook-policy' | 'duplicate-id' | 'status';

export type NeedsReviewReason =
  | 'status-needs-review'
  | 'status-unverified'
  | 'level-disagreement'
  | 'conflicting-reading'
  | 'conflicting-meaning'
  | 'duplicate-candidate'
  | 'unverified-textbook-mapping';

export interface PreservedSpellingTrace {
  lexemeId: string;
  field: string;
  original: string;
  normalized: string;
}

export interface RejectedRecordReport {
  index: number;
  lexemeId: string | null;
  category: RejectionCategory;
  issues: string[];
}

export interface MissingProvenanceReport {
  lexemeId: string;
  missingFields: string[];
}

export interface DuplicateReport {
  lexemeId: string;
  matchedLexemeId: string;
  matchingForm: string;
  matchingReading: string;
  reason: 'same-id' | 'same-form-reading-gloss';
}

export interface ConflictReport {
  lexemeId: string;
  conflictingLexemeId: string | null;
  conflictType: 'reading' | 'meaning' | 'level';
  details: string;
}

export interface NeedsReviewReport {
  lexemeId: string;
  reasons: NeedsReviewReason[];
  details: string[];
}

export interface AcceptedRecordReport {
  lexemeId: string;
  status: Lexeme['status'];
  nfcNormalizedFields: PreservedSpellingTrace[];
}

export interface ImportReportSummary {
  totalRecords: number;
  acceptedCount: number;
  rejectedCount: number;
  needsReviewCount: number;
  duplicateCount: number;
  conflictCount: number;
  missingProvenanceCount: number;
  nfcNormalizedCount: number;
}

export interface ImportReport {
  datasetVersion: string;
  checksum: string;
  generatedAt: string;
  summary: ImportReportSummary;
  accepted: AcceptedRecordReport[];
  rejected: RejectedRecordReport[];
  needsReview: NeedsReviewReport[];
  duplicates: DuplicateReport[];
  conflicts: ConflictReport[];
  missingProvenance: MissingProvenanceReport[];
}

export interface ExistingCatalogIndexEntry {
  lexemeId: string;
  primaryForm: string;
  readings: string[];
  glosses: string[];
}

export interface ImportPipelineOptions {
  existingEntries?: ReadonlyArray<ExistingCatalogIndexEntry>;
}

export interface PersistImportOptions extends ImportPipelineOptions {
  force?: boolean;
}

export interface ImportPersistenceResult {
  applied: boolean;
  isRepeatImport: boolean;
  skippedWrite: boolean;
  upsertResult: CatalogUpsertResult | null;
}

export interface ImportBatchExecutionResult {
  report: ImportReport;
  catalog: CatalogMetadataPayload | null;
  persistence?: ImportPersistenceResult;
}

const PLACEHOLDER_MARKERS = ['replace', 'review required', 'placeholder', 'todo', 'tbd', 'unknown'];
const PLACEHOLDER_PATTERN = new RegExp(
  PLACEHOLDER_MARKERS.map((marker) => `\\b${marker.replace(/\s+/g, '\\s+')}\\b`).join('|'),
  'i',
);

function isPlaceholderText(value: string): boolean {
  return PLACEHOLDER_PATTERN.test(value.trim());
}

function isPlaceholderSource(source: SourceRecord): boolean {
  if (source.id === 'source-placeholder') {
    return true;
  }
  try {
    const parsedUrl = new URL(source.url);
    if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
      return true;
    }
    if (parsedUrl.hostname === 'example.org' || parsedUrl.hostname === 'example.com') {
      return true;
    }
  } catch {
    return true;
  }
  return (
    isPlaceholderText(source.name) ||
    isPlaceholderText(source.license) ||
    isPlaceholderText(source.attributionText)
  );
}

function extractLexemeId(rawRecord: unknown): string | null {
  if (
    rawRecord !== null &&
    typeof rawRecord === 'object' &&
    'lexeme' in rawRecord &&
    rawRecord.lexeme !== null &&
    typeof rawRecord.lexeme === 'object' &&
    'id' in rawRecord.lexeme &&
    typeof rawRecord.lexeme.id === 'string'
  ) {
    const trimmed = rawRecord.lexeme.id.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  return null;
}

interface IndexedEntry {
  lexemeId: string;
  primaryFormKey: string;
  primaryFormDisplay: string;
  readingKeys: string[];
  readingDisplays: string[];
  glossKeys: Set<string>;
}

function addNeedsReview(
  map: Map<string, { reasons: Set<NeedsReviewReason>; details: string[] }>,
  lexemeId: string,
  reason: NeedsReviewReason,
  detail: string,
): void {
  const existing = map.get(lexemeId) ?? { reasons: new Set<NeedsReviewReason>(), details: [] };
  existing.reasons.add(reason);
  existing.details.push(detail);
  map.set(lexemeId, existing);
}

/**
 * Pure validation, NFC normalization, provenance verification, and conflict/duplicate detection
 * pipeline matching docs/VOCABULARY_DATA_PLAN.md.
 */
export function runImportPipeline(
  rawBatch: RawImportBatchInput | unknown,
  options: ImportPipelineOptions = {},
): { report: ImportReport; catalog: CatalogMetadataPayload | null } {
  const envelope = rawImportBatchEnvelopeSchema.parse(rawBatch);

  const sourceMap = new Map<string, SourceRecord>();
  for (const rawSource of envelope.sources) {
    const normalizedSource: SourceRecord = {
      ...rawSource,
      name: normalizeToNfc(rawSource.name).normalized,
      license: normalizeToNfc(rawSource.license).normalized,
      attributionText: normalizeToNfc(rawSource.attributionText).normalized,
      transformationNotes: rawSource.transformationNotes
        ? normalizeToNfc(rawSource.transformationNotes).normalized
        : undefined,
    };
    sourceMap.set(normalizedSource.id, normalizedSource);
  }

  const acceptedReports: AcceptedRecordReport[] = [];
  const rejectedReports: RejectedRecordReport[] = [];
  const missingProvenanceReports: MissingProvenanceReport[] = [];
  const duplicateReports: DuplicateReport[] = [];
  const conflictReports: ConflictReport[] = [];
  const needsReviewMap = new Map<string, { reasons: Set<NeedsReviewReason>; details: string[] }>();

  const lexemes: Lexeme[] = [];
  const forms: Form[] = [];
  const readings: Reading[] = [];
  const senses: Sense[] = [];
  const levelAssignments: LevelAssignment[] = [];
  const textbookMappings: TextbookMapping[] = [];
  const examples: Example[] = [];
  const referencedSourceIds = new Set<string>();

  const seenLexemeIds = new Set<string>();
  const seenChildIds = {
    form: new Set<string>(),
    reading: new Set<string>(),
    sense: new Set<string>(),
    levelAssignment: new Set<string>(),
    textbookMapping: new Set<string>(),
    example: new Set<string>(),
  };
  const indexedByForm = new Map<string, IndexedEntry[]>();

  if (options.existingEntries) {
    for (const entry of options.existingEntries) {
      const formKey = normalizeJapaneseForComparison(entry.primaryForm);
      const bucket = indexedByForm.get(formKey) ?? [];
      bucket.push({
        lexemeId: entry.lexemeId,
        primaryFormKey: formKey,
        primaryFormDisplay: entry.primaryForm,
        readingKeys: entry.readings.map(normalizeJapaneseForComparison),
        readingDisplays: [...entry.readings],
        glossKeys: new Set(entry.glosses.map(normalizeEnglishGlossForComparison)),
      });
      indexedByForm.set(formKey, bucket);
    }
  }

  let nfcNormalizedCount = 0;

  for (let index = 0; index < envelope.records.length; index += 1) {
    const rawItem = envelope.records[index];
    const parsedRecord = rawImportRecordSchema.safeParse(rawItem);

    if (!parsedRecord.success) {
      rejectedReports.push({
        index,
        lexemeId: extractLexemeId(rawItem),
        category: 'schema',
        issues: parsedRecord.error.issues.map(
          (issue) => `${issue.path.join('.') || 'record'}: ${issue.message}`,
        ),
      });
      continue;
    }

    const record = parsedRecord.data;
    const lexemeId = record.lexeme.id;

    if (record.lexeme.status === 'rejected') {
      rejectedReports.push({
        index,
        lexemeId,
        category: 'status',
        issues: ['Record status is "rejected" and cannot be imported.'],
      });
      continue;
    }

    if (seenLexemeIds.has(lexemeId)) {
      duplicateReports.push({
        lexemeId,
        matchedLexemeId: lexemeId,
        matchingForm: record.forms[0]?.text ?? '',
        matchingReading: record.readings[0]?.text ?? '',
        reason: 'same-id',
      });
      rejectedReports.push({
        index,
        lexemeId,
        category: 'duplicate-id',
        issues: [`Duplicate lexeme id "${lexemeId}" within the same import batch.`],
      });
      continue;
    }

    // Stage record-scoped sources locally so rejected records cannot mutate batch sourceMap.
    const recordSourceMap = new Map<string, SourceRecord>(sourceMap);
    const stagedRecordSources: SourceRecord[] = [];
    for (const rawSource of record.sources) {
      const normalizedSource: SourceRecord = {
        ...rawSource,
        name: normalizeToNfc(rawSource.name).normalized,
        license: normalizeToNfc(rawSource.license).normalized,
        attributionText: normalizeToNfc(rawSource.attributionText).normalized,
        transformationNotes: rawSource.transformationNotes
          ? normalizeToNfc(rawSource.transformationNotes).normalized
          : undefined,
      };
      recordSourceMap.set(normalizedSource.id, normalizedSource);
      stagedRecordSources.push(normalizedSource);
    }

    // Verify internal lexeme references, primaryFormId, and child entity ID uniqueness.
    const schemaIssues: string[] = [];
    const formIds = new Set(record.forms.map((form) => form.id));
    if (!formIds.has(record.lexeme.primaryFormId)) {
      schemaIssues.push(
        `primaryFormId "${record.lexeme.primaryFormId}" is not present in record.forms.`,
      );
    }

    const verifyChildEntities = (
      items: ReadonlyArray<{ id: string; lexemeId?: string }>,
      label: keyof typeof seenChildIds,
    ) => {
      const localIds = new Set<string>();
      for (const item of items) {
        if (item.lexemeId && item.lexemeId !== lexemeId) {
          schemaIssues.push(
            `${label} "${item.id}" declares lexemeId "${item.lexemeId}" instead of "${lexemeId}".`,
          );
        }
        if (localIds.has(item.id) || seenChildIds[label].has(item.id)) {
          schemaIssues.push(`Duplicate ${label} id "${item.id}" within import batch.`);
        } else {
          localIds.add(item.id);
        }
      }
    };

    verifyChildEntities(record.forms, 'form');
    verifyChildEntities(record.readings, 'reading');
    verifyChildEntities(record.senses, 'sense');
    verifyChildEntities(record.levelAssignments, 'levelAssignment');
    verifyChildEntities(record.textbookMappings, 'textbookMapping');
    verifyChildEntities(record.examples, 'example');

    if (schemaIssues.length > 0) {
      rejectedReports.push({
        index,
        lexemeId,
        category: 'schema',
        issues: schemaIssues,
      });
      continue;
    }

    // Provenance, license, and textbook verification policy checks.
    const missingFields: string[] = [];
    const licenseIssues: string[] = [];
    const textbookIssues: string[] = [];
    const recordSourceIds = new Set<string>();

    const checkSourceRef = (sourceId: string, fieldLabel: string) => {
      const source = recordSourceMap.get(sourceId);
      if (!source) {
        missingFields.push(`${fieldLabel}: unknown sourceId "${sourceId}"`);
        return;
      }
      if (isPlaceholderSource(source)) {
        licenseIssues.push(
          `${fieldLabel}: source "${source.id}" uses placeholder/unverified license or URL metadata.`,
        );
        return;
      }
      recordSourceIds.add(source.id);
    };

    for (const reading of record.readings) {
      if (reading.sourceIds.length === 0) {
        missingFields.push(`readings[${reading.id}].sourceIds`);
      } else {
        for (const sourceId of reading.sourceIds) {
          checkSourceRef(sourceId, `readings[${reading.id}]`);
        }
      }
    }

    for (const sense of record.senses) {
      if (sense.sourceIds.length === 0) {
        missingFields.push(`senses[${sense.id}].sourceIds`);
      } else {
        for (const sourceId of sense.sourceIds) {
          checkSourceRef(sourceId, `senses[${sense.id}]`);
        }
      }
    }

    for (const assignment of record.levelAssignments) {
      checkSourceRef(assignment.sourceId, `levelAssignments[${assignment.id}]`);
    }

    for (const example of record.examples) {
      checkSourceRef(example.sourceId, `examples[${example.id}]`);
      if (!example.license || isPlaceholderText(example.license)) {
        licenseIssues.push(`examples[${example.id}]: missing or placeholder license.`);
      }
      if (!example.attribution || isPlaceholderText(example.attribution)) {
        missingFields.push(`examples[${example.id}].attribution`);
      }
    }

    for (const mapping of record.textbookMappings) {
      const verificationSource = recordSourceMap.get(mapping.verificationSourceId);
      if (!verificationSource) {
        missingFields.push(`textbookMappings[${mapping.id}].verificationSourceId`);
      } else if (isPlaceholderSource(verificationSource)) {
        textbookIssues.push(
          `textbookMappings[${mapping.id}]: verificationSourceId "${mapping.verificationSourceId}" is an unverified placeholder.`,
        );
      } else {
        recordSourceIds.add(verificationSource.id);
      }
    }

    if (missingFields.length > 0) {
      missingProvenanceReports.push({ lexemeId, missingFields });
      rejectedReports.push({
        index,
        lexemeId,
        category: 'provenance',
        issues: missingFields,
      });
      continue;
    }

    if (textbookIssues.length > 0) {
      rejectedReports.push({
        index,
        lexemeId,
        category: 'textbook-policy',
        issues: textbookIssues,
      });
      continue;
    }

    if (licenseIssues.length > 0) {
      rejectedReports.push({
        index,
        lexemeId,
        category: 'license',
        issues: licenseIssues,
      });
      continue;
    }

    // NFC normalization while preserving spelling trace.
    const nfcTraces: PreservedSpellingTrace[] = [];
    const trackNfc = (field: string, rawText: string): string => {
      const res = normalizeToNfc(rawText);
      if (res.changedByNfc) {
        nfcNormalizedCount += 1;
        nfcTraces.push({
          lexemeId,
          field,
          original: res.original,
          normalized: res.normalized,
        });
      }
      return res.normalized;
    };

    const normalizedLexeme: Lexeme = {
      id: lexemeId,
      primaryFormId: record.lexeme.primaryFormId,
      recommendedLevel: record.lexeme.recommendedLevel,
      topicIds: [...record.lexeme.topicIds],
      status: record.lexeme.status,
      createdAt: record.lexeme.createdAt ?? envelope.generatedAt,
      updatedAt: record.lexeme.updatedAt ?? envelope.generatedAt,
    };

    const normalizedForms: Form[] = record.forms.map((form) => ({
      id: form.id,
      lexemeId,
      text: trackNfc(`forms[${form.id}].text`, form.text),
      script: form.script,
      isPrimary: form.isPrimary,
    }));

    const normalizedReadings: Reading[] = record.readings.map((reading) => ({
      id: reading.id,
      lexemeId,
      text: trackNfc(`readings[${reading.id}].text`, reading.text),
      readingType: reading.readingType,
      sourceIds: [...reading.sourceIds],
    }));

    const normalizedSenses: Sense[] = record.senses.map((sense) => ({
      id: sense.id,
      lexemeId,
      glosses: sense.glosses.map((gloss, glossIdx) =>
        trackNfc(`senses[${sense.id}].glosses[${glossIdx}]`, gloss),
      ),
      partOfSpeech: [...sense.partOfSpeech],
      usageNote: sense.usageNote
        ? trackNfc(`senses[${sense.id}].usageNote`, sense.usageNote)
        : undefined,
      sourceIds: [...sense.sourceIds],
    }));

    const normalizedAssignments: LevelAssignment[] = record.levelAssignments.map((assignment) => ({
      id: assignment.id,
      lexemeId,
      level: assignment.level,
      sourceId: assignment.sourceId,
      confidence: assignment.confidence,
      notes: assignment.notes
        ? trackNfc(`levelAssignments[${assignment.id}].notes`, assignment.notes)
        : undefined,
    }));

    const normalizedMappings: TextbookMapping[] = record.textbookMappings.map((mapping) => ({
      id: mapping.id,
      lexemeId,
      textbook: mapping.textbook,
      edition: trackNfc(`textbookMappings[${mapping.id}].edition`, mapping.edition),
      volume: trackNfc(`textbookMappings[${mapping.id}].volume`, mapping.volume),
      lesson: trackNfc(`textbookMappings[${mapping.id}].lesson`, mapping.lesson),
      section: mapping.section
        ? trackNfc(`textbookMappings[${mapping.id}].section`, mapping.section)
        : undefined,
      verificationSourceId: mapping.verificationSourceId,
      status: mapping.status,
    }));

    const normalizedExamples: Example[] = record.examples.map((example) => ({
      id: example.id,
      lexemeId,
      japanese: trackNfc(`examples[${example.id}].japanese`, example.japanese),
      reading: example.reading
        ? trackNfc(`examples[${example.id}].reading`, example.reading)
        : undefined,
      english: trackNfc(`examples[${example.id}].english`, example.english),
      sourceId: example.sourceId,
      author: example.author,
      license: normalizeToNfc(example.license ?? '').normalized,
      attribution: normalizeToNfc(example.attribution ?? '').normalized,
    }));

    // Quality flags & review queues (preserving source-specific level claims).
    if (normalizedLexeme.status === 'needs_review') {
      addNeedsReview(
        needsReviewMap,
        lexemeId,
        'status-needs-review',
        'Lexeme status is marked needs_review.',
      );
    } else if (normalizedLexeme.status === 'unverified') {
      addNeedsReview(
        needsReviewMap,
        lexemeId,
        'status-unverified',
        'Lexeme is unverified and should not be exposed as confirmed content until reviewed.',
      );
    }

    const assignedLevels = new Set(normalizedAssignments.map((a) => a.level));
    if (assignedLevels.size > 1) {
      const detail = `Multiple sources disagree on JLPT level (${Array.from(assignedLevels).sort().join(' vs ')}).`;
      conflictReports.push({
        lexemeId,
        conflictingLexemeId: null,
        conflictType: 'level',
        details: detail,
      });
      addNeedsReview(needsReviewMap, lexemeId, 'level-disagreement', detail);
    } else if (
      assignedLevels.size === 1 &&
      normalizedLexeme.recommendedLevel !== null &&
      !assignedLevels.has(normalizedLexeme.recommendedLevel)
    ) {
      const detail = `Recommended level (${normalizedLexeme.recommendedLevel}) differs from source assignment (${Array.from(assignedLevels)[0]}).`;
      conflictReports.push({
        lexemeId,
        conflictingLexemeId: null,
        conflictType: 'level',
        details: detail,
      });
      addNeedsReview(needsReviewMap, lexemeId, 'level-disagreement', detail);
    }

    for (const mapping of normalizedMappings) {
      if (mapping.status === 'needs_review') {
        addNeedsReview(
          needsReviewMap,
          lexemeId,
          'unverified-textbook-mapping',
          `Textbook mapping ${mapping.textbook} (${mapping.edition} ${mapping.lesson}) is marked needs_review.`,
        );
      }
    }

    // Duplicate & homograph/conflict detection by normalized primary written form.
    const primaryForm =
      normalizedForms.find((form) => form.id === normalizedLexeme.primaryFormId) ??
      normalizedForms[0]!;
    const formKey = normalizeJapaneseForComparison(primaryForm.text);
    const readingKeys = normalizedReadings
      .filter((reading) => reading.readingType === 'kana')
      .map((reading) => normalizeJapaneseForComparison(reading.text));
    const readingDisplays = normalizedReadings
      .filter((reading) => reading.readingType === 'kana')
      .map((reading) => reading.text);
    const glossKeys = new Set(
      normalizedSenses.flatMap((sense) => sense.glosses.map(normalizeEnglishGlossForComparison)),
    );

    const existingWithSameForm = indexedByForm.get(formKey) ?? [];
    for (const candidate of existingWithSameForm) {
      const hasSharedReading =
        readingKeys.length > 0 &&
        candidate.readingKeys.some((candidateReading) => readingKeys.includes(candidateReading));

      const hasDisjointReadings =
        readingKeys.length > 0 && candidate.readingKeys.length > 0 && !hasSharedReading;

      const hasSharedGloss = Array.from(glossKeys).some((gloss) => candidate.glossKeys.has(gloss));

      if (hasSharedReading && hasSharedGloss) {
        const matchedReading = readingDisplays[0] ?? candidate.readingDisplays[0] ?? '';
        duplicateReports.push({
          lexemeId,
          matchedLexemeId: candidate.lexemeId,
          matchingForm: primaryForm.text,
          matchingReading: matchedReading,
          reason: 'same-form-reading-gloss',
        });
        addNeedsReview(
          needsReviewMap,
          lexemeId,
          'duplicate-candidate',
          `Shares primary form "${primaryForm.text}", reading "${matchedReading}", and English gloss with "${candidate.lexemeId}".`,
        );
      } else if (hasDisjointReadings) {
        const detail = `Homograph "${primaryForm.text}" has distinct readings against "${candidate.lexemeId}" (${candidate.readingDisplays.join(', ')} vs ${readingDisplays.join(', ')}).`;
        conflictReports.push({
          lexemeId,
          conflictingLexemeId: candidate.lexemeId,
          conflictType: 'reading',
          details: detail,
        });
        addNeedsReview(needsReviewMap, lexemeId, 'conflicting-reading', detail);
      } else if (hasSharedReading && !hasSharedGloss) {
        const detail = `Entry "${primaryForm.text}" (${readingDisplays.join(', ')}) has disjoint English glosses compared to "${candidate.lexemeId}".`;
        conflictReports.push({
          lexemeId,
          conflictingLexemeId: candidate.lexemeId,
          conflictType: 'meaning',
          details: detail,
        });
        addNeedsReview(needsReviewMap, lexemeId, 'conflicting-meaning', detail);
      }
    }

    existingWithSameForm.push({
      lexemeId,
      primaryFormKey: formKey,
      primaryFormDisplay: primaryForm.text,
      readingKeys,
      readingDisplays,
      glossKeys,
    });
    indexedByForm.set(formKey, existingWithSameForm);
    seenLexemeIds.add(lexemeId);
    for (const source of stagedRecordSources) {
      sourceMap.set(source.id, source);
    }
    for (const form of normalizedForms) seenChildIds.form.add(form.id);
    for (const reading of normalizedReadings) seenChildIds.reading.add(reading.id);
    for (const sense of normalizedSenses) seenChildIds.sense.add(sense.id);
    for (const assignment of normalizedAssignments) seenChildIds.levelAssignment.add(assignment.id);
    for (const mapping of normalizedMappings) seenChildIds.textbookMapping.add(mapping.id);
    for (const example of normalizedExamples) seenChildIds.example.add(example.id);

    lexemes.push(normalizedLexeme);
    forms.push(...normalizedForms);
    readings.push(...normalizedReadings);
    senses.push(...normalizedSenses);
    levelAssignments.push(...normalizedAssignments);
    textbookMappings.push(...normalizedMappings);
    examples.push(...normalizedExamples);
    for (const sid of recordSourceIds) {
      referencedSourceIds.add(sid);
    }

    acceptedReports.push({
      lexemeId,
      status: normalizedLexeme.status,
      nfcNormalizedFields: nfcTraces,
    });
  }

  const catalogSources = Array.from(referencedSourceIds)
    .map((id) => sourceMap.get(id))
    .filter((source): source is SourceRecord => source !== undefined);

  const canonicalContentForChecksum = {
    datasetVersion: envelope.datasetVersion,
    sources: catalogSources,
    lexemes,
    forms,
    readings,
    senses,
    levelAssignments,
    textbookMappings,
    examples,
  };
  const checksum = computeDeterministicChecksum(canonicalContentForChecksum);

  const candidateCatalog: CatalogMetadataPayload = {
    datasetVersion: envelope.datasetVersion,
    checksum,
    updatedAt: envelope.generatedAt,
    sources: catalogSources,
    lexemes,
    forms,
    readings,
    senses,
    levelAssignments,
    textbookMappings,
    examples,
  };

  const catalog =
    lexemes.length > 0 || envelope.records.length === 0
      ? catalogMetadataPayloadSchema.parse(candidateContentPayload(candidateCatalog))
      : null;

  const needsReview: NeedsReviewReport[] = Array.from(needsReviewMap.entries()).map(
    ([lexemeId, value]) => ({
      lexemeId,
      reasons: Array.from(value.reasons),
      details: value.details,
    }),
  );

  const report: ImportReport = {
    datasetVersion: envelope.datasetVersion,
    checksum,
    generatedAt: envelope.generatedAt,
    summary: {
      totalRecords: envelope.records.length,
      acceptedCount: acceptedReports.length,
      rejectedCount: rejectedReports.length,
      needsReviewCount: needsReview.length,
      duplicateCount: duplicateReports.length,
      conflictCount: conflictReports.length,
      missingProvenanceCount: missingProvenanceReports.length,
      nfcNormalizedCount,
    },
    accepted: acceptedReports,
    rejected: rejectedReports,
    needsReview,
    duplicates: duplicateReports,
    conflicts: conflictReports,
    missingProvenance: missingProvenanceReports,
  };

  return { report, catalog };
}

function candidateContentPayload(payload: CatalogMetadataPayload): CatalogMetadataPayload {
  return payload;
}

/**
 * Runs the import/quality pipeline against IndexedDB idempotently.
 * - Reads existing lexeme index from Dexie to detect cross-batch duplicates/conflicts.
 * - Skips redundant writes if the exact (datasetVersion, checksum) is already stored.
 * - Never overwrites reviewStates or reviewLogs.
 */
export async function importVocabularyBatch(
  db: NihongoPathDatabase,
  rawBatch: RawImportBatchInput | unknown,
  options: PersistImportOptions = {},
): Promise<ImportBatchExecutionResult> {
  const [
    existingLexemes,
    existingForms,
    existingReadings,
    existingSenses,
    metaVersion,
    metaChecksum,
  ] = await Promise.all([
    db.lexemes.toArray(),
    db.forms.toArray(),
    db.readings.toArray(),
    db.senses.toArray(),
    db.datasetMeta.get('datasetVersion'),
    db.datasetMeta.get('datasetChecksum'),
  ]);

  const formsById = new Map<string, Form>();
  for (const form of existingForms) {
    formsById.set(form.id, form);
  }
  const readingsByLexeme = new Map<string, string[]>();
  for (const reading of existingReadings) {
    if (reading.readingType === 'kana') {
      const list = readingsByLexeme.get(reading.lexemeId) ?? [];
      list.push(reading.text);
      readingsByLexeme.set(reading.lexemeId, list);
    }
  }
  const glossesByLexeme = new Map<string, string[]>();
  for (const sense of existingSenses) {
    const list = glossesByLexeme.get(sense.lexemeId) ?? [];
    list.push(...sense.glosses);
    glossesByLexeme.set(sense.lexemeId, list);
  }

  const incomingIds = new Set<string>();
  if (
    rawBatch !== null &&
    typeof rawBatch === 'object' &&
    'records' in rawBatch &&
    Array.isArray(rawBatch.records)
  ) {
    for (const item of rawBatch.records) {
      const id = extractLexemeId(item);
      if (id) incomingIds.add(id);
    }
  }

  const existingEntries: ExistingCatalogIndexEntry[] = options.existingEntries
    ? [...options.existingEntries]
    : existingLexemes
        // Do not flag the exact same lexemeId updating itself on re-import as a duplicate.
        .filter((lexeme) => !incomingIds.has(lexeme.id))
        .map((lexeme) => ({
          lexemeId: lexeme.id,
          primaryForm: formsById.get(lexeme.primaryFormId)?.text ?? '',
          readings: readingsByLexeme.get(lexeme.id) ?? [],
          glosses: glossesByLexeme.get(lexeme.id) ?? [],
        }))
        .filter((entry) => entry.primaryForm.length > 0);

  const { report, catalog } = runImportPipeline(rawBatch, { existingEntries });

  const isRepeatImport =
    metaVersion?.value === report.datasetVersion && metaChecksum?.value === report.checksum;

  if (!catalog || (isRepeatImport && !options.force)) {
    return {
      report,
      catalog,
      persistence: {
        applied: false,
        isRepeatImport,
        skippedWrite: isRepeatImport,
        upsertResult: null,
      },
    };
  }

  const upsertResult = await upsertCatalogMetadata(db, catalog);

  return {
    report,
    catalog,
    persistence: {
      applied: true,
      isRepeatImport,
      skippedWrite: false,
      upsertResult,
    },
  };
}
