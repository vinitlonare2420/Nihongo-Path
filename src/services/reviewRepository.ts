import type { NihongoPathDatabase } from '@/db/nihongoDb';
import { reviewLogSchema, reviewStateSchema } from '@/schemas/vocabulary';
import type { DailyReviewActivity, ProgressSnapshot } from '@/types/foundation';
import type { ReviewLog, ReviewState } from '@/types/vocabulary';

function formatLocalDateIso(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export async function saveReviewState(
  db: NihongoPathDatabase,
  rawState: ReviewState,
): Promise<ReviewState> {
  const state = reviewStateSchema.parse(rawState);
  await db.reviewStates.put(state);
  return state;
}

export async function getReviewState(
  db: NihongoPathDatabase,
  lexemeId: string,
): Promise<ReviewState | undefined> {
  return db.reviewStates.get(lexemeId);
}

export async function appendReviewLog(
  db: NihongoPathDatabase,
  rawLog: ReviewLog,
): Promise<ReviewLog> {
  const log = reviewLogSchema.parse(rawLog);
  await db.reviewLogs.put(log);
  return log;
}

/**
 * Persists updated review state and its audit log atomically in one transaction.
 */
export async function recordReviewEvent(
  db: NihongoPathDatabase,
  rawState: ReviewState,
  rawLog: ReviewLog,
): Promise<{ state: ReviewState; log: ReviewLog }> {
  const state = reviewStateSchema.parse(rawState);
  const log = reviewLogSchema.parse(rawLog);

  if (state.lexemeId !== log.lexemeId) {
    throw new Error(
      `Review event lexemeId mismatch: state="${state.lexemeId}" vs log="${log.lexemeId}".`,
    );
  }

  await db.transaction('rw', [db.reviewStates, db.reviewLogs], async () => {
    await db.reviewStates.put(state);
    await db.reviewLogs.put(log);
  });

  return { state, log };
}

export async function listDueReviewStates(
  db: NihongoPathDatabase,
  nowMs: number,
): Promise<ReviewState[]> {
  const dueRows = await db.reviewStates.where('dueAt').belowOrEqual(nowMs).toArray();
  return dueRows.filter((row) => row.status !== 'suspended' && row.status !== 'new');
}

export async function listReviewLogsForLexeme(
  db: NihongoPathDatabase,
  lexemeId: string,
): Promise<ReviewLog[]> {
  return db.reviewLogs
    .where('[lexemeId+reviewedAt]')
    .between([lexemeId, 0], [lexemeId, Number.MAX_SAFE_INTEGER], true, true)
    .toArray();
}

export async function getProgressSnapshot(
  db: NihongoPathDatabase,
  nowMs: number = Date.now(),
): Promise<ProgressSnapshot> {
  const [lexemes, reviewStates, reviewLogs] = await Promise.all([
    db.lexemes.toArray(),
    db.reviewStates.toArray(),
    db.reviewLogs.toArray(),
  ]);

  const stateByLexemeId = new Map<string, ReviewState>();
  for (const state of reviewStates) {
    stateByLexemeId.set(state.lexemeId, state);
  }

  let learnedCount = 0;
  let learningCount = 0;
  let newCount = 0;
  let dueCount = 0;
  let n5LearnedCount = 0;
  let n4LearnedCount = 0;

  for (const lexeme of lexemes) {
    const state = stateByLexemeId.get(lexeme.id);
    const status = state?.status ?? 'new';

    if (status === 'known') {
      learnedCount += 1;
      if (lexeme.recommendedLevel === 'N5') n5LearnedCount += 1;
      if (lexeme.recommendedLevel === 'N4') n4LearnedCount += 1;
    } else if (status === 'learning' || status === 'review') {
      learningCount += 1;
    } else if (status === 'new') {
      newCount += 1;
    }

    if (state && state.status !== 'suspended' && state.status !== 'new' && state.dueAt <= nowMs) {
      dueCount += 1;
    }
  }

  const nowDate = new Date(nowMs);
  const todayIso = formatLocalDateIso(nowDate);
  const formatter = new Intl.DateTimeFormat('en-US', { weekday: 'short' });

  const dailyCounts = new Map<string, number>();
  const firstReviewedDayByLexeme = new Map<string, string>();
  const sortedLogs = [...reviewLogs].sort((a, b) => a.reviewedAt - b.reviewedAt);

  for (const log of sortedLogs) {
    const iso = formatLocalDateIso(new Date(log.reviewedAt));
    dailyCounts.set(iso, (dailyCounts.get(iso) ?? 0) + 1);
    if (!firstReviewedDayByLexeme.has(log.lexemeId)) {
      firstReviewedDayByLexeme.set(log.lexemeId, iso);
    }
  }

  let todayNewCount = 0;
  for (const firstDayIso of firstReviewedDayByLexeme.values()) {
    if (firstDayIso === todayIso) {
      todayNewCount += 1;
    }
  }

  const recentActivity: DailyReviewActivity[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date(nowDate);
    day.setDate(nowDate.getDate() - offset);
    const iso = formatLocalDateIso(day);
    recentActivity.push({
      dateIso: iso,
      label: formatter.format(day),
      reviewCount: dailyCounts.get(iso) ?? 0,
    });
  }

  let streakDays = 0;
  const cursor = new Date(nowDate);
  while ((dailyCounts.get(formatLocalDateIso(cursor)) ?? 0) > 0) {
    streakDays += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return {
    learnedCount,
    learningCount,
    newCount,
    dueCount,
    todayReviewedCount: dailyCounts.get(todayIso) ?? 0,
    todayNewCount,
    streakDays,
    n5LearnedCount,
    n4LearnedCount,
    recentActivity,
  };
}
