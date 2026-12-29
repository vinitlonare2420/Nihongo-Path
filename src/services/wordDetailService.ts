import { getSharedDatabase, type NihongoPathDatabase } from '@/db/nihongoDb';
import { getReviewState, saveReviewState } from '@/services/reviewRepository';
import { getLexemeBundle } from '@/services/vocabularyRepository';
import type {
  Example,
  Form,
  LevelAssignment,
  Lexeme,
  LexemeStatus,
  Reading,
  ReviewState,
  ReviewStatus,
  Sense,
  SourceRecord,
  TextbookMapping,
} from '@/types/vocabulary';

const MS_PER_DAY = 86_400_000;
const DEFAULT_KNOWN_INTERVAL_DAYS = 14;
const PLACEHOLDER_MARKERS = ['replace', 'review required', 'placeholder', 'todo', 'tbd'];

function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isPlaceholderValue(value: string): boolean {
  const lower = value.trim().toLowerCase();
  return lower.length === 0 || PLACEHOLDER_MARKERS.some((marker) => lower.includes(marker));
}

export interface WordDetailSourceInfo extends SourceRecord {
  safeHref: string | null;
}

export interface WordDetailModel {
  lexeme: Lexeme;
  primaryForm: Form;
  alternateForms: Form[];
  readings: Reading[];
  senses: Sense[];
  levelAssignments: LevelAssignment[];
  verifiedTextbookMappings: TextbookMapping[];
  unverifiedTextbookMappings: TextbookMapping[];
  examples: Example[];
  sources: WordDetailSourceInfo[];
  sourceNameById: Record<string, string>;
  reviewStatus: ReviewStatus;
  reviewState: ReviewState | null;
  hasUnverifiedContent: boolean;
}

export type WordDetailLoadResult =
  | { kind: 'not_found' }
  | { kind: 'unconfirmed'; lexemeId: string; lexemeStatus: LexemeStatus }
  | { kind: 'ready'; detail: WordDetailModel };

export interface LoadWordDetailOptions {
  includeUnverified?: boolean;
}

export async function loadWordDetail(
  db: NihongoPathDatabase = getSharedDatabase(),
  lexemeId: string,
  options: LoadWordDetailOptions = {},
): Promise<WordDetailLoadResult> {
  if (typeof indexedDB === 'undefined') {
    return { kind: 'not_found' };
  }

  const trimmedId = lexemeId.trim();
  if (!trimmedId) {
    return { kind: 'not_found' };
  }

  const bundle = await getLexemeBundle(db, trimmedId);
  if (!bundle) {
    return { kind: 'not_found' };
  }

  const { lexeme } = bundle;
  const includeUnverified = Boolean(options.includeUnverified);

  if ((lexeme.status === 'unverified' || lexeme.status === 'rejected') && !includeUnverified) {
    return {
      kind: 'unconfirmed',
      lexemeId: lexeme.id,
      lexemeStatus: lexeme.status,
    };
  }

  const primaryForm =
    bundle.forms.find((form) => form.id === lexeme.primaryFormId) ??
    bundle.forms.find((form) => form.isPrimary) ??
    bundle.forms[0];

  if (!primaryForm) {
    return { kind: 'not_found' };
  }

  const alternateForms = bundle.forms.filter((form) => form.id !== primaryForm.id);
  const verifiedTextbookMappings = bundle.textbookMappings.filter(
    (mapping) => mapping.status === 'verified',
  );
  const unverifiedTextbookMappings = includeUnverified
    ? bundle.textbookMappings.filter((mapping) => mapping.status === 'needs_review')
    : [];

  const validExamples = bundle.examples.filter(
    (example) => !isPlaceholderValue(example.license) && !isPlaceholderValue(example.attribution),
  );

  const sources: WordDetailSourceInfo[] = bundle.sources
    .filter((source) => !isPlaceholderValue(source.name) && !isPlaceholderValue(source.license))
    .map((source) => ({
      ...source,
      safeHref: isSafeHttpUrl(source.url) ? source.url : null,
    }));

  const sourceNameById: Record<string, string> = {};
  for (const source of bundle.sources) {
    sourceNameById[source.id] = source.name;
  }

  const reviewState = (await getReviewState(db, lexeme.id)) ?? null;
  const hasUnverifiedContent =
    lexeme.status !== 'verified' || unverifiedTextbookMappings.length > 0;

  return {
    kind: 'ready',
    detail: {
      lexeme,
      primaryForm,
      alternateForms,
      readings: bundle.readings,
      senses: bundle.senses,
      levelAssignments: bundle.levelAssignments,
      verifiedTextbookMappings,
      unverifiedTextbookMappings,
      examples: validExamples,
      sources,
      sourceNameById,
      reviewStatus: reviewState?.status ?? 'new',
      reviewState,
      hasUnverifiedContent,
    },
  };
}

export async function addLexemeToStudy(
  db: NihongoPathDatabase = getSharedDatabase(),
  lexemeId: string,
  nowMs: number = Date.now(),
): Promise<ReviewState> {
  const lexeme = await db.lexemes.get(lexemeId);
  if (!lexeme || lexeme.status === 'unverified' || lexeme.status === 'rejected') {
    throw new Error('Cannot add an unverified or missing vocabulary entry to study.');
  }

  const existing = await getReviewState(db, lexemeId);
  if (existing && (existing.status === 'learning' || existing.status === 'review')) {
    return existing;
  }

  const nextState: ReviewState = {
    lexemeId,
    status: 'learning',
    dueAt: nowMs,
    intervalDays: existing?.intervalDays ?? 0,
    ease: existing?.ease ?? 2.5,
    repetitions: existing?.repetitions ?? 0,
    lapses: existing?.lapses ?? 0,
    lastReviewedAt: existing?.lastReviewedAt,
    lastRating: existing?.lastRating,
  };

  return saveReviewState(db, nextState);
}

export async function markLexemeKnown(
  db: NihongoPathDatabase = getSharedDatabase(),
  lexemeId: string,
  nowMs: number = Date.now(),
): Promise<ReviewState> {
  const lexeme = await db.lexemes.get(lexemeId);
  if (!lexeme || lexeme.status === 'unverified' || lexeme.status === 'rejected') {
    throw new Error('Cannot mark an unverified or missing vocabulary entry as known.');
  }

  const existing = await getReviewState(db, lexemeId);
  const nextIntervalDays = Math.max(existing?.intervalDays ?? 0, DEFAULT_KNOWN_INTERVAL_DAYS);

  const nextState: ReviewState = {
    lexemeId,
    status: 'known',
    dueAt: nowMs + nextIntervalDays * MS_PER_DAY,
    intervalDays: nextIntervalDays,
    ease: existing?.ease ?? 2.5,
    repetitions: existing?.repetitions ?? 0,
    lapses: existing?.lapses ?? 0,
    lastReviewedAt: nowMs,
    lastRating: existing?.lastRating,
  };

  return saveReviewState(db, nextState);
}
