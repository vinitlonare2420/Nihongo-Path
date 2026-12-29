import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { CURRENT_SCHEMA_VERSION, SCHEMA_V1_STORES } from '@/db/migrations';
import { NihongoPathDatabase } from '@/db/nihongoDb';

const createdDbNames: string[] = [];

function nextDbName(prefix: string): string {
  const name = `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  createdDbNames.push(name);
  return name;
}

afterEach(async () => {
  while (createdDbNames.length > 0) {
    const name = createdDbNames.pop();
    if (name) {
      await Dexie.delete(name);
    }
  }
});

describe('NihongoPathDatabase schema and migrations', () => {
  it('initializes all 12 tables at the current schema version', async () => {
    const db = new NihongoPathDatabase(nextDbName('nihongo-init'));
    await db.open();

    expect(db.verno).toBe(CURRENT_SCHEMA_VERSION);
    const tableNames = db.tables.map((table) => table.name).sort();
    expect(tableNames).toEqual([
      'datasetMeta',
      'examples',
      'forms',
      'levelAssignments',
      'lexemes',
      'readings',
      'reviewLogs',
      'reviewStates',
      'senses',
      'settings',
      'sources',
      'textbookMappings',
    ]);

    db.close();
  });

  it('migrates v1 database to v2 without losing review states or logs', async () => {
    const dbName = nextDbName('nihongo-migrate');

    // Seed a v1 database first.
    const v1Db = new Dexie(dbName);
    v1Db.version(1).stores(SCHEMA_V1_STORES);
    await v1Db.open();

    await v1Db.table('reviewStates').put({
      lexemeId: 'lex-synthetic-1',
      status: 'review',
      dueAt: 1_700_000_000_000,
      intervalDays: 3,
      ease: 2.5,
      repetitions: 2,
      lapses: 0,
      lastReviewedAt: 1_699_999_000_000,
      lastRating: 'good',
    });
    await v1Db.table('reviewLogs').put({
      id: 'log-v1-1',
      lexemeId: 'lex-synthetic-1',
      reviewedAt: 1_699_999_000_000,
      rating: 'good',
      direction: 'ja-en',
      previousDueAt: 1_699_900_000_000,
      nextDueAt: 1_700_000_000_000,
    });
    v1Db.close();

    // Reopen through NihongoPathDatabase to trigger v1 -> v2 upgrade.
    const upgradedDb = new NihongoPathDatabase(dbName);
    await upgradedDb.open();

    expect(upgradedDb.verno).toBe(2);
    expect((await upgradedDb.datasetMeta.get('schemaVersion'))?.value).toBe('2');
    expect(await upgradedDb.reviewStates.get('lex-synthetic-1')).toMatchObject({
      status: 'review',
      intervalDays: 3,
      repetitions: 2,
    });
    expect(await upgradedDb.reviewLogs.get('log-v1-1')).toMatchObject({
      rating: 'good',
      direction: 'ja-en',
    });

    upgradedDb.close();
  });
});
