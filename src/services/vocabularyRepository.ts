import type { NihongoPathDatabase } from '@/db/nihongoDb';
import { catalogMetadataPayloadSchema } from '@/schemas/vocabulary';
import type { DatasetStatusSnapshot, StudyLevelScope } from '@/types/foundation';
import type { CatalogMetadataPayload, Lexeme, VocabularyEntryBundle } from '@/types/vocabulary';

export interface CatalogUpsertResult {
  datasetVersion: string;
  lexemesUpserted: number;
  sourcesUpserted: number;
  formsUpserted: number;
  readingsUpserted: number;
  sensesUpserted: number;
  levelAssignmentsUpserted: number;
  textbookMappingsUpserted: number;
  examplesUpserted: number;
}

/**
 * Validates and idempotently upserts catalog metadata into IndexedDB.
 * Deliberately excludes `reviewStates` and `reviewLogs` from the transaction so
 * dataset updates can never overwrite or reset user study progress.
 */
export async function upsertCatalogMetadata(
  db: NihongoPathDatabase,
  rawPayload: CatalogMetadataPayload,
): Promise<CatalogUpsertResult> {
  const payload = catalogMetadataPayloadSchema.parse(rawPayload);

  await db.transaction(
    'rw',
    [
      db.sources,
      db.lexemes,
      db.forms,
      db.readings,
      db.senses,
      db.levelAssignments,
      db.textbookMappings,
      db.examples,
      db.datasetMeta,
    ],
    async () => {
      if (payload.sources.length > 0) await db.sources.bulkPut(payload.sources);
      if (payload.lexemes.length > 0) await db.lexemes.bulkPut(payload.lexemes);
      if (payload.forms.length > 0) await db.forms.bulkPut(payload.forms);
      if (payload.readings.length > 0) await db.readings.bulkPut(payload.readings);
      if (payload.senses.length > 0) await db.senses.bulkPut(payload.senses);
      if (payload.levelAssignments.length > 0) {
        await db.levelAssignments.bulkPut(payload.levelAssignments);
      }
      if (payload.textbookMappings.length > 0) {
        await db.textbookMappings.bulkPut(payload.textbookMappings);
      }
      if (payload.examples.length > 0) await db.examples.bulkPut(payload.examples);

      const metaEntries = [
        { key: 'datasetVersion', value: payload.datasetVersion },
        { key: 'datasetUpdatedAt', value: payload.updatedAt },
      ];
      if (payload.checksum) {
        metaEntries.push({ key: 'datasetChecksum', value: payload.checksum });
      }
      await db.datasetMeta.bulkPut(metaEntries);
    },
  );

  return {
    datasetVersion: payload.datasetVersion,
    lexemesUpserted: payload.lexemes.length,
    sourcesUpserted: payload.sources.length,
    formsUpserted: payload.forms.length,
    readingsUpserted: payload.readings.length,
    sensesUpserted: payload.senses.length,
    levelAssignmentsUpserted: payload.levelAssignments.length,
    textbookMappingsUpserted: payload.textbookMappings.length,
    examplesUpserted: payload.examples.length,
  };
}

export async function getLexemeBundle(
  db: NihongoPathDatabase,
  lexemeId: string,
): Promise<VocabularyEntryBundle | null> {
  const lexeme = await db.lexemes.get(lexemeId);
  if (!lexeme) {
    return null;
  }

  const [forms, readings, senses, levelAssignments, textbookMappings, examples] = await Promise.all(
    [
      db.forms.where('lexemeId').equals(lexemeId).toArray(),
      db.readings.where('lexemeId').equals(lexemeId).toArray(),
      db.senses.where('lexemeId').equals(lexemeId).toArray(),
      db.levelAssignments.where('lexemeId').equals(lexemeId).toArray(),
      db.textbookMappings.where('lexemeId').equals(lexemeId).toArray(),
      db.examples.where('lexemeId').equals(lexemeId).toArray(),
    ],
  );

  const referencedSourceIds = new Set<string>();
  for (const reading of readings) {
    for (const sourceId of reading.sourceIds) referencedSourceIds.add(sourceId);
  }
  for (const sense of senses) {
    for (const sourceId of sense.sourceIds) referencedSourceIds.add(sourceId);
  }
  for (const assignment of levelAssignments) {
    referencedSourceIds.add(assignment.sourceId);
  }
  for (const mapping of textbookMappings) {
    referencedSourceIds.add(mapping.verificationSourceId);
  }
  for (const example of examples) {
    referencedSourceIds.add(example.sourceId);
  }

  const sources =
    referencedSourceIds.size > 0
      ? (await db.sources.bulkGet(Array.from(referencedSourceIds))).filter(
          (source): source is NonNullable<typeof source> => source !== undefined,
        )
      : [];

  return {
    lexeme,
    forms,
    readings,
    senses,
    levelAssignments,
    textbookMappings,
    examples,
    sources,
  };
}

export async function listLexemesByLevel(
  db: NihongoPathDatabase,
  level: StudyLevelScope,
): Promise<Lexeme[]> {
  if (level === 'ALL') {
    return db.lexemes.toArray();
  }
  return db.lexemes.where('recommendedLevel').equals(level).toArray();
}

export async function getDatasetStatus(db: NihongoPathDatabase): Promise<DatasetStatusSnapshot> {
  const [totalLexemes, n5Count, n4Count, versionMeta] = await Promise.all([
    db.lexemes.count(),
    db.lexemes.where('recommendedLevel').equals('N5').count(),
    db.lexemes.where('recommendedLevel').equals('N4').count(),
    db.datasetMeta.get('datasetVersion'),
  ]);

  return {
    hasImportedData: totalLexemes > 0,
    datasetVersion: versionMeta?.value ?? null,
    totalLexemes,
    n5Count,
    n4Count,
  };
}
