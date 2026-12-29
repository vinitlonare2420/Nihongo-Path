import type { CardDirection, JlptLevel, ReviewRating } from '@/types/foundation';

export type LexemeStatus = 'verified' | 'needs_review' | 'unverified' | 'rejected';
export type FormScript = 'kanji' | 'hiragana' | 'katakana' | 'mixed';
export type ReadingType = 'kana' | 'romaji';
export type AssignmentConfidence = 'high' | 'medium' | 'low';
export type TextbookTitle = 'Genki' | 'Minna no Nihongo';
export type TextbookMappingStatus = 'verified' | 'needs_review';
export type ReviewStatus = 'new' | 'learning' | 'review' | 'known' | 'suspended';

export interface Lexeme {
  id: string;
  primaryFormId: string;
  recommendedLevel: JlptLevel | null;
  topicIds: string[];
  status: LexemeStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Form {
  id: string;
  lexemeId: string;
  text: string;
  script: FormScript;
  isPrimary: boolean;
}

export interface Reading {
  id: string;
  lexemeId: string;
  text: string;
  readingType: ReadingType;
  sourceIds: string[];
}

export interface Sense {
  id: string;
  lexemeId: string;
  glosses: string[];
  partOfSpeech: string[];
  usageNote?: string;
  sourceIds: string[];
}

export interface LevelAssignment {
  id: string;
  lexemeId: string;
  level: JlptLevel;
  sourceId: string;
  confidence: AssignmentConfidence;
  notes?: string;
}

export interface TextbookMapping {
  id: string;
  lexemeId: string;
  textbook: TextbookTitle;
  edition: string;
  volume: string;
  lesson: string;
  section?: string;
  verificationSourceId: string;
  status: TextbookMappingStatus;
}

export interface Example {
  id: string;
  lexemeId: string;
  japanese: string;
  reading?: string;
  english: string;
  sourceId: string;
  author?: string;
  license: string;
  attribution: string;
}

export interface SourceRecord {
  id: string;
  name: string;
  url: string;
  versionOrAccessDate: string;
  license: string;
  attributionText: string;
  transformationNotes?: string;
}

export interface ReviewState {
  lexemeId: string;
  status: ReviewStatus;
  dueAt: number;
  intervalDays: number;
  ease: number;
  repetitions: number;
  lapses: number;
  lastReviewedAt?: number;
  lastRating?: ReviewRating;
}

export interface ReviewLog {
  id: string;
  lexemeId: string;
  reviewedAt: number;
  rating: ReviewRating;
  direction: CardDirection;
  previousDueAt: number;
  nextDueAt: number;
}

export interface SettingRecord {
  key: string;
  value: unknown;
}

export interface DatasetMetaRecord {
  key: string;
  value: string;
}

/**
 * Full hydrated view of a single vocabulary entry keeping every concept separate.
 */
export interface VocabularyEntryBundle {
  lexeme: Lexeme;
  forms: Form[];
  readings: Reading[];
  senses: Sense[];
  levelAssignments: LevelAssignment[];
  textbookMappings: TextbookMapping[];
  examples: Example[];
  sources: SourceRecord[];
}

/**
 * Versioned catalog payload used by idempotent metadata upserts.
 * Intentionally excludes reviewStates and reviewLogs so catalog refreshes never overwrite progress.
 */
export interface CatalogMetadataPayload {
  datasetVersion: string;
  checksum?: string;
  updatedAt: string;
  sources: SourceRecord[];
  lexemes: Lexeme[];
  forms: Form[];
  readings: Reading[];
  senses: Sense[];
  levelAssignments: LevelAssignment[];
  textbookMappings: TextbookMapping[];
  examples: Example[];
}
