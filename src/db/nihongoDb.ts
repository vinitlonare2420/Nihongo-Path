import Dexie, { type Table } from 'dexie';
import { applySchemaMigrations, NIHONGO_DB_NAME } from '@/db/migrations';
import type {
  DatasetMetaRecord,
  Example,
  Form,
  LevelAssignment,
  Lexeme,
  Reading,
  ReviewLog,
  ReviewState,
  Sense,
  SettingRecord,
  SourceRecord,
  TextbookMapping,
} from '@/types/vocabulary';

export class NihongoPathDatabase extends Dexie {
  lexemes!: Table<Lexeme, string>;
  forms!: Table<Form, string>;
  readings!: Table<Reading, string>;
  senses!: Table<Sense, string>;
  levelAssignments!: Table<LevelAssignment, string>;
  textbookMappings!: Table<TextbookMapping, string>;
  examples!: Table<Example, string>;
  sources!: Table<SourceRecord, string>;
  reviewStates!: Table<ReviewState, string>;
  reviewLogs!: Table<ReviewLog, string>;
  settings!: Table<SettingRecord, string>;
  datasetMeta!: Table<DatasetMetaRecord, string>;

  constructor(databaseName: string = NIHONGO_DB_NAME) {
    super(databaseName);
    applySchemaMigrations(this);
  }
}

let sharedDbInstance: NihongoPathDatabase | null = null;

export function getSharedDatabase(): NihongoPathDatabase {
  if (!sharedDbInstance) {
    sharedDbInstance = new NihongoPathDatabase();
  }
  return sharedDbInstance;
}
