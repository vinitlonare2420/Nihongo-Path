import type { NihongoPathDatabase } from '@/db/nihongoDb';
import type { RawImportBatchInput } from '@/schemas/importPipeline';
import { importVocabularyBatch, type ImportBatchExecutionResult } from '@/services/import/importPipeline';

/**
 * Empty starter dataset used until verified, legally licensed N5/N4 vocabulary
 * datasets are reviewed and imported per docs/VOCABULARY_DATA_PLAN.md.
 */
export const STARTER_EMPTY_DATASET: RawImportBatchInput = {
  datasetVersion: '0.0.0-empty',
  generatedAt: '2026-12-30T00:00:00.000Z',
  sources: [],
  records: [],
};

export async function initializeEmptyStarterDataset(
  db: NihongoPathDatabase,
): Promise<ImportBatchExecutionResult> {
  return importVocabularyBatch(db, STARTER_EMPTY_DATASET);
}
