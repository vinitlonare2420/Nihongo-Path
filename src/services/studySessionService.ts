import { getSharedDatabase, type NihongoPathDatabase } from '@/db/nihongoDb';
import { listDueReviewStates, recordReviewEvent } from '@/services/reviewRepository';
import { scheduleFlashcardReview, type StudySchedulerFn } from '@/services/studyScheduler';
import type {
  CardDirection,
  JlptLevel,
  ReviewRating,
  SessionMode,
  StudyLevelScope,
} from '@/types/foundation';
import type {
  Form,
  LevelAssignment,
  Lexeme,
  Reading,
  ReviewLog,
  ReviewState,
  Sense,
} from '@/types/vocabulary';

export interface StudyCardItem {
  lexemeId: string;
  primaryForm: string;
  primaryReading: string | null;
  alternateForms: string[];
  glosses: string[];
  partOfSpeech: string[];
  usageNote: string | null;
  recommendedLevel: JlptLevel | null;
  sourceLevels: JlptLevel[];
  sourceNames: string[];
  reviewState: ReviewState | null;
}

export interface LoadStudyQueueOptions {
  mode: SessionMode;
  levelScope: StudyLevelScope;
  limit?: number;
  nowMs?: number;
}

export interface SubmitFlashcardRatingParams {
  card: StudyCardItem;
  rating: ReviewRating;
  direction: CardDirection;
  nowMs?: number;
  scheduler?: StudySchedulerFn;
}

let logSequence = 0;

function nextReviewLogId(lexemeId: string, nowMs: number): string {
  logSequence += 1;
  return `log-${lexemeId}-${nowMs}-${logSequence}`;
}

async function getScopedVerifiedLexemes(
  db: NihongoPathDatabase,
  levelScope: StudyLevelScope,
): Promise<Lexeme[]> {
  const verifiedLexemes = await db.lexemes.where('status').equals('verified').toArray();
  if (verifiedLexemes.length === 0 || levelScope === 'ALL') {
    return verifiedLexemes;
  }

  const assignmentsForLevel = await db.levelAssignments.where('level').equals(levelScope).toArray();
  const assignedIds = new Set(assignmentsForLevel.map((item) => item.lexemeId));

  return verifiedLexemes.filter(
    (lexeme) => lexeme.recommendedLevel === levelScope || assignedIds.has(lexeme.id),
  );
}

async function hydrateStudyCards(
  db: NihongoPathDatabase,
  lexemes: ReadonlyArray<Lexeme>,
  stateByLexemeId: Map<string, ReviewState>,
): Promise<StudyCardItem[]> {
  if (lexemes.length === 0) {
    return [];
  }

  const lexemeIds = lexemes.map((lexeme) => lexeme.id);
  const [forms, readings, senses, assignments] = await Promise.all([
    db.forms.where('lexemeId').anyOf(lexemeIds).toArray(),
    db.readings.where('lexemeId').anyOf(lexemeIds).toArray(),
    db.senses.where('lexemeId').anyOf(lexemeIds).toArray(),
    db.levelAssignments.where('lexemeId').anyOf(lexemeIds).toArray(),
  ]);

  const referencedSourceIds = new Set<string>();
  for (const reading of readings) {
    for (const sid of reading.sourceIds) referencedSourceIds.add(sid);
  }
  for (const sense of senses) {
    for (const sid of sense.sourceIds) referencedSourceIds.add(sid);
  }
  for (const assignment of assignments) {
    referencedSourceIds.add(assignment.sourceId);
  }

  const sourceRecords =
    referencedSourceIds.size > 0 ? await db.sources.bulkGet(Array.from(referencedSourceIds)) : [];
  const sourceNameById = new Map<string, string>();
  for (const source of sourceRecords) {
    if (source) {
      sourceNameById.set(source.id, source.name);
    }
  }

  const formsByLexeme = new Map<string, Form[]>();
  for (const form of forms) {
    const list = formsByLexeme.get(form.lexemeId) ?? [];
    list.push(form);
    formsByLexeme.set(form.lexemeId, list);
  }

  const readingsByLexeme = new Map<string, Reading[]>();
  for (const reading of readings) {
    const list = readingsByLexeme.get(reading.lexemeId) ?? [];
    list.push(reading);
    readingsByLexeme.set(reading.lexemeId, list);
  }

  const sensesByLexeme = new Map<string, Sense[]>();
  for (const sense of senses) {
    const list = sensesByLexeme.get(sense.lexemeId) ?? [];
    list.push(sense);
    sensesByLexeme.set(sense.lexemeId, list);
  }

  const assignmentsByLexeme = new Map<string, LevelAssignment[]>();
  for (const assignment of assignments) {
    const list = assignmentsByLexeme.get(assignment.lexemeId) ?? [];
    list.push(assignment);
    assignmentsByLexeme.set(assignment.lexemeId, list);
  }

  const cards: StudyCardItem[] = [];
  for (const lexeme of lexemes) {
    const entryForms = formsByLexeme.get(lexeme.id) ?? [];
    const primaryFormObj =
      entryForms.find((form) => form.id === lexeme.primaryFormId) ??
      entryForms.find((form) => form.isPrimary) ??
      entryForms[0];
    if (!primaryFormObj) continue;

    const alternateForms = entryForms
      .filter((form) => form.id !== primaryFormObj.id)
      .map((form) => form.text);

    const entryReadings = readingsByLexeme.get(lexeme.id) ?? [];
    const kanaReadings = entryReadings
      .filter((reading) => reading.readingType === 'kana')
      .map((reading) => reading.text);

    const entrySenses = sensesByLexeme.get(lexeme.id) ?? [];
    const glosses = Array.from(new Set(entrySenses.flatMap((sense) => sense.glosses)));
    if (glosses.length === 0) continue;

    const partOfSpeech = Array.from(new Set(entrySenses.flatMap((sense) => sense.partOfSpeech)));
    const usageNote = entrySenses.find((sense) => Boolean(sense.usageNote))?.usageNote ?? null;

    const entryAssignments = assignmentsByLexeme.get(lexeme.id) ?? [];
    const sourceLevels = Array.from(new Set(entryAssignments.map((a) => a.level))).sort();

    const entrySourceIds = new Set<string>();
    for (const reading of entryReadings) {
      for (const sid of reading.sourceIds) entrySourceIds.add(sid);
    }
    for (const sense of entrySenses) {
      for (const sid of sense.sourceIds) entrySourceIds.add(sid);
    }

    const sourceNames = Array.from(entrySourceIds)
      .map((id) => sourceNameById.get(id) ?? id)
      .filter((name) => name.length > 0);

    cards.push({
      lexemeId: lexeme.id,
      primaryForm: primaryFormObj.text,
      primaryReading: kanaReadings[0] ?? entryReadings[0]?.text ?? null,
      alternateForms,
      glosses,
      partOfSpeech,
      usageNote,
      recommendedLevel: lexeme.recommendedLevel,
      sourceLevels,
      sourceNames,
      reviewState: stateByLexemeId.get(lexeme.id) ?? null,
    });
  }

  return cards;
}

/**
 * Loads an ordered study queue from IndexedDB for due-review or new-word sessions.
 * Unverified/rejected lexemes are never queued.
 */
export async function loadStudyQueue(
  db: NihongoPathDatabase = getSharedDatabase(),
  options: LoadStudyQueueOptions,
): Promise<StudyCardItem[]> {
  if (typeof indexedDB === 'undefined') {
    return [];
  }

  const nowMs = options.nowMs ?? Date.now();
  const scopedLexemes = await getScopedVerifiedLexemes(db, options.levelScope);
  if (scopedLexemes.length === 0) {
    return [];
  }

  const lexemeById = new Map<string, Lexeme>();
  for (const lexeme of scopedLexemes) {
    lexemeById.set(lexeme.id, lexeme);
  }

  if (options.mode === 'due') {
    const dueStates = await listDueReviewStates(db, nowMs);
    const scopedDueStates = dueStates
      .filter((state) => lexemeById.has(state.lexemeId))
      .sort((a, b) => a.dueAt - b.dueAt || a.lexemeId.localeCompare(b.lexemeId));

    const limitedStates =
      options.limit !== undefined
        ? scopedDueStates.slice(0, Math.max(0, options.limit))
        : scopedDueStates;

    const orderedLexemes = limitedStates
      .map((state) => lexemeById.get(state.lexemeId))
      .filter((lexeme): lexeme is Lexeme => lexeme !== undefined);

    const stateMap = new Map<string, ReviewState>();
    for (const state of limitedStates) {
      stateMap.set(state.lexemeId, state);
    }

    return hydrateStudyCards(db, orderedLexemes, stateMap);
  }

  // New-word mode: lexemes with no reviewState or explicit status === 'new'.
  const allStates = await db.reviewStates.bulkGet(scopedLexemes.map((lexeme) => lexeme.id));
  const stateMap = new Map<string, ReviewState>();
  const newLexemes: Lexeme[] = [];

  for (let i = 0; i < scopedLexemes.length; i += 1) {
    const lexeme = scopedLexemes[i]!;
    const state = allStates[i];
    if (!state || state.status === 'new') {
      if (state) {
        stateMap.set(lexeme.id, state);
      }
      newLexemes.push(lexeme);
    }
  }

  newLexemes.sort((a, b) => {
    const levelOrder = (lvl: JlptLevel | null) => (lvl === 'N5' ? 0 : lvl === 'N4' ? 1 : 2);
    const diff = levelOrder(a.recommendedLevel) - levelOrder(b.recommendedLevel);
    return diff !== 0 ? diff : a.id.localeCompare(b.id);
  });

  const limitedNew =
    options.limit !== undefined ? newLexemes.slice(0, Math.max(0, options.limit)) : newLexemes;

  return hydrateStudyCards(db, limitedNew, stateMap);
}

/**
 * Schedules the next review state using the isolated scheduler and persists both
 * reviewState and reviewLog atomically to IndexedDB.
 */
export async function submitFlashcardRating(
  db: NihongoPathDatabase = getSharedDatabase(),
  params: SubmitFlashcardRatingParams,
): Promise<{ nextState: ReviewState; log: ReviewLog }> {
  const nowMs = params.nowMs ?? Date.now();
  const scheduler = params.scheduler ?? scheduleFlashcardReview;

  const rawPreviousDueAt = params.card.reviewState?.dueAt;
  const previousDueAt =
    rawPreviousDueAt !== undefined && Number.isFinite(rawPreviousDueAt) && rawPreviousDueAt >= 0
      ? rawPreviousDueAt
      : nowMs;
  const nextState = scheduler(params.card.lexemeId, params.card.reviewState, params.rating, nowMs);

  const log: ReviewLog = {
    id: nextReviewLogId(params.card.lexemeId, nowMs),
    lexemeId: params.card.lexemeId,
    reviewedAt: nowMs,
    rating: params.rating,
    direction: params.direction,
    previousDueAt,
    nextDueAt: nextState.dueAt,
  };

  const persisted = await recordReviewEvent(db, nextState, log);
  return {
    nextState: persisted.state,
    log: persisted.log,
  };
}
