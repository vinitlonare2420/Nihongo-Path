import type Dexie from 'dexie';

export const NIHONGO_DB_NAME = 'nihongo-path';
export const CURRENT_SCHEMA_VERSION = 2;

/**
 * Version 1: Initial schema matching docs/DATABASE_SCHEMA.md logical tables and indexes.
 */
export const SCHEMA_V1_STORES: Record<string, string> = {
  lexemes: 'id, recommendedLevel, status, *topicIds',
  forms: 'id, lexemeId, text',
  readings: 'id, lexemeId, text',
  senses: 'id, lexemeId',
  levelAssignments: 'id, lexemeId, level, sourceId, [lexemeId+sourceId]',
  textbookMappings: 'id, lexemeId, textbook, [textbook+lesson]',
  examples: 'id, lexemeId, sourceId',
  sources: 'id, name',
  reviewStates: 'lexemeId, dueAt, status',
  reviewLogs: 'id, lexemeId, reviewedAt, [lexemeId+reviewedAt]',
  settings: 'key',
  datasetMeta: 'key',
};

/**
 * Version 2: Adds compound index [status+dueAt] on reviewStates and updatedAt on lexemes
 * plus textbook status index for faster verified-only queries, without touching existing records.
 */
export const SCHEMA_V2_STORES: Record<string, string> = {
  ...SCHEMA_V1_STORES,
  lexemes: 'id, recommendedLevel, status, *topicIds, updatedAt',
  textbookMappings: 'id, lexemeId, textbook, status, [textbook+lesson]',
  reviewStates: 'lexemeId, dueAt, status, [status+dueAt]',
};

/**
 * Applies versioned Dexie schema definitions and non-destructive migrations.
 * Review states and review logs are always preserved across schema upgrades.
 */
export function applySchemaMigrations(db: Dexie): void {
  db.version(1).stores(SCHEMA_V1_STORES);

  db.version(2)
    .stores(SCHEMA_V2_STORES)
    .upgrade(async (tx) => {
      const datasetMetaTable = tx.table<{ key: string; value: string }>('datasetMeta');
      await datasetMetaTable.put({
        key: 'schemaVersion',
        value: '2',
      });
    });
}
