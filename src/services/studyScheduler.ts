import type { ReviewRating } from '@/types/foundation';
import type { ReviewState, ReviewStatus } from '@/types/vocabulary';

export const MS_PER_MINUTE = 60_000;
export const MS_PER_HOUR = 3_600_000;
export const MS_PER_DAY = 86_400_000;

export const DEFAULT_EASE = 2.5;
export const MIN_EASE = 1.3;
export const MAX_EASE = 3.5;
export const MAX_INTERVAL_DAYS = 3_650;

export const AGAIN_RELEARNING_MINUTES = 10;
export const HARD_FIRST_INTERVAL_DAYS = 0.5;
export const GOOD_FIRST_INTERVAL_DAYS = 1;
export const GOOD_SECOND_INTERVAL_DAYS = 3;
export const EASY_FIRST_INTERVAL_DAYS = 4;

export const EASE_DELTAS: Readonly<Record<ReviewRating, number>> = {
  again: -0.2,
  hard: -0.15,
  good: 0,
  easy: 0.15,
};

const VALID_REVIEW_STATUSES: ReadonlySet<ReviewStatus> = new Set<ReviewStatus>([
  'new',
  'learning',
  'review',
  'known',
  'suspended',
]);

export interface SchedulerClock {
  nowMs: () => number;
}

export const systemClock: SchedulerClock = {
  nowMs: () => Date.now(),
};

export type StudySchedulerFn = (
  lexemeId: string,
  previousState: ReviewState | null,
  rating: ReviewRating,
  nowMs: number,
) => ReviewState;

export interface SrsScheduler {
  schedule: (
    lexemeId: string,
    previousState: ReviewState | null,
    rating: ReviewRating,
    nowMsOverride?: number,
  ) => ReviewState;
}

export interface NormalizedReviewStateResult {
  state: ReviewState;
  recovered: boolean;
  issues: string[];
}

function roundTwoDecimals(value: number): number {
  return Math.round(value * 100) / 100;
}

function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

function assertValidTimestamp(nowMs: number): number {
  if (!Number.isFinite(nowMs) || nowMs < 0) {
    throw new RangeError(
      `Invalid scheduler timestamp "${String(nowMs)}": expected a finite non-negative epoch ms value.`,
    );
  }
  return Math.trunc(nowMs);
}

export function clampEase(value: number): number {
  if (!Number.isFinite(value) || value <= 0) {
    return DEFAULT_EASE;
  }
  return Math.min(MAX_EASE, Math.max(MIN_EASE, roundTwoDecimals(value)));
}

export function clampIntervalDays(value: number): number {
  if (!Number.isFinite(value) || value <= 0) {
    return 0;
  }
  return Math.min(MAX_INTERVAL_DAYS, roundOneDecimal(value));
}

/**
 * Inspects and deterministically recovers a possibly corrupted or partially migrated ReviewState.
 * Never throws for invalid persisted state fields; records every repair in `issues`.
 */
export function inspectAndNormalizeReviewState(
  lexemeId: string,
  previousState: ReviewState | null | undefined,
  nowMs: number,
): NormalizedReviewStateResult {
  const safeNow = assertValidTimestamp(nowMs);

  if (previousState === null || previousState === undefined) {
    return {
      state: {
        lexemeId,
        status: 'new',
        dueAt: safeNow,
        intervalDays: 0,
        ease: DEFAULT_EASE,
        repetitions: 0,
        lapses: 0,
      },
      recovered: false,
      issues: [],
    };
  }

  const issues: string[] = [];

  if (previousState.lexemeId !== lexemeId) {
    issues.push(`lexemeId mismatch ("${previousState.lexemeId}" -> "${lexemeId}")`);
  }

  let status: ReviewStatus = previousState.status;
  if (!VALID_REVIEW_STATUSES.has(status)) {
    issues.push(`invalid status "${String(status)}" reset to "new"`);
    status = 'new';
  }

  let ease = previousState.ease;
  if (!Number.isFinite(ease) || ease <= 0) {
    issues.push(`invalid ease "${String(ease)}" reset to ${DEFAULT_EASE}`);
    ease = DEFAULT_EASE;
  } else {
    const clamped = clampEase(ease);
    if (clamped !== ease) {
      issues.push(`ease ${ease} clamped to ${clamped}`);
    }
    ease = clamped;
  }

  let intervalDays = previousState.intervalDays;
  if (!Number.isFinite(intervalDays) || intervalDays < 0) {
    issues.push(`invalid intervalDays "${String(intervalDays)}" reset to 0`);
    intervalDays = 0;
  } else {
    const clamped = clampIntervalDays(intervalDays);
    if (clamped !== intervalDays) {
      issues.push(`intervalDays ${intervalDays} clamped to ${clamped}`);
    }
    intervalDays = clamped;
  }

  let repetitions = previousState.repetitions;
  if (!Number.isFinite(repetitions) || repetitions < 0 || !Number.isInteger(repetitions)) {
    const repaired = Number.isFinite(repetitions) && repetitions > 0 ? Math.floor(repetitions) : 0;
    issues.push(`invalid repetitions "${String(repetitions)}" reset to ${repaired}`);
    repetitions = repaired;
  }

  let lapses = previousState.lapses;
  if (!Number.isFinite(lapses) || lapses < 0 || !Number.isInteger(lapses)) {
    const repaired = Number.isFinite(lapses) && lapses > 0 ? Math.floor(lapses) : 0;
    issues.push(`invalid lapses "${String(lapses)}" reset to ${repaired}`);
    lapses = repaired;
  }

  let dueAt = previousState.dueAt;
  if (!Number.isFinite(dueAt) || dueAt < 0) {
    issues.push(`invalid dueAt "${String(dueAt)}" reset to ${safeNow}`);
    dueAt = safeNow;
  }

  const normalized: ReviewState = {
    lexemeId,
    status,
    dueAt,
    intervalDays,
    ease,
    repetitions,
    lapses,
  };

  if (
    previousState.lastReviewedAt !== undefined &&
    Number.isFinite(previousState.lastReviewedAt) &&
    previousState.lastReviewedAt >= 0
  ) {
    normalized.lastReviewedAt = previousState.lastReviewedAt;
  }

  if (
    previousState.lastRating === 'again' ||
    previousState.lastRating === 'hard' ||
    previousState.lastRating === 'good' ||
    previousState.lastRating === 'easy'
  ) {
    normalized.lastRating = previousState.lastRating;
  }

  return {
    state: normalized,
    recovered: issues.length > 0,
    issues,
  };
}

export function normalizeReviewState(
  lexemeId: string,
  previousState: ReviewState | null | undefined,
  nowMs: number,
): ReviewState {
  return inspectAndNormalizeReviewState(lexemeId, previousState, nowMs).state;
}

/**
 * Deterministic, explainable SM-2-inspired spaced repetition scheduler for the MVP.
 *
 * All intervals are computed strictly in elapsed UTC milliseconds from `nowMs` so scheduling
 * is monotonic and immune to DST transitions and browser timezone shifts.
 * This algorithm does not claim scientifically precise retention probabilities.
 */
export const scheduleFlashcardReview: StudySchedulerFn = (
  lexemeId,
  previousState,
  rating,
  nowMs,
) => {
  const safeNow = assertValidTimestamp(nowMs);
  const { state: prev } = inspectAndNormalizeReviewState(lexemeId, previousState, safeNow);

  const prevEase = prev.ease;
  const prevReps = prev.repetitions;
  const prevLapses = prev.lapses;
  const prevInterval = prev.intervalDays;

  if (rating === 'again') {
    const countsAsLapse = prevReps > 0 || prev.status === 'review' || prev.status === 'known';
    return {
      lexemeId,
      status: 'learning',
      dueAt: safeNow + AGAIN_RELEARNING_MINUTES * MS_PER_MINUTE,
      intervalDays: 0,
      ease: clampEase(prevEase + EASE_DELTAS.again),
      repetitions: 0,
      lapses: countsAsLapse ? prevLapses + 1 : prevLapses,
      lastReviewedAt: safeNow,
      lastRating: 'again',
    };
  }

  if (rating === 'hard') {
    const intervalDays =
      prevReps === 0
        ? HARD_FIRST_INTERVAL_DAYS
        : clampIntervalDays(Math.max(1, roundOneDecimal(Math.max(1, prevInterval) * 1.2)));
    return {
      lexemeId,
      status: prevReps >= 1 ? 'review' : 'learning',
      dueAt: safeNow + Math.round(intervalDays * MS_PER_DAY),
      intervalDays,
      ease: clampEase(prevEase + EASE_DELTAS.hard),
      repetitions: prevReps + 1,
      lapses: prevLapses,
      lastReviewedAt: safeNow,
      lastRating: 'hard',
    };
  }

  if (rating === 'good') {
    const intervalDays =
      prevReps === 0
        ? GOOD_FIRST_INTERVAL_DAYS
        : prevReps === 1
          ? GOOD_SECOND_INTERVAL_DAYS
          : clampIntervalDays(Math.max(3, Math.round(Math.max(1, prevInterval) * prevEase)));
    return {
      lexemeId,
      status: 'review',
      dueAt: safeNow + Math.round(intervalDays * MS_PER_DAY),
      intervalDays,
      ease: clampEase(prevEase + EASE_DELTAS.good),
      repetitions: prevReps + 1,
      lapses: prevLapses,
      lastReviewedAt: safeNow,
      lastRating: 'good',
    };
  }

  // Easy rating
  const intervalDays =
    prevReps === 0
      ? EASY_FIRST_INTERVAL_DAYS
      : clampIntervalDays(Math.max(4, Math.round(Math.max(1, prevInterval) * prevEase * 1.3)));
  return {
    lexemeId,
    status: 'review',
    dueAt: safeNow + Math.round(intervalDays * MS_PER_DAY),
    intervalDays,
    ease: clampEase(prevEase + EASE_DELTAS.easy),
    repetitions: prevReps + 1,
    lapses: prevLapses,
    lastReviewedAt: safeNow,
    lastRating: 'easy',
  };
};

/**
 * Creates an SRS scheduler instance bound to an injectable clock.
 */
export function createSrsScheduler(clock: SchedulerClock = systemClock): SrsScheduler {
  return {
    schedule(lexemeId, previousState, rating, nowMsOverride) {
      const nowMs = nowMsOverride ?? clock.nowMs();
      return scheduleFlashcardReview(lexemeId, previousState, rating, nowMs);
    },
  };
}

/**
 * Returns true if the given review state is active and due at or before `nowMs`.
 * Suspended and new entries are excluded from due review queues.
 */
export function isReviewDue(state: ReviewState | null | undefined, nowMs: number): boolean {
  const safeNow = assertValidTimestamp(nowMs);
  if (!state) {
    return false;
  }
  if (!VALID_REVIEW_STATUSES.has(state.status)) {
    return false;
  }
  if (state.status === 'suspended' || state.status === 'new') {
    return false;
  }
  if (!Number.isFinite(state.dueAt) || state.dueAt < 0) {
    return true;
  }
  return state.dueAt <= safeNow;
}

/**
 * Formats a timestamp as a YYYY-MM-DD calendar day key in the specified IANA time zone
 * (or UTC by default), suitable for deterministic day-boundary and streak calculations.
 */
export function getStudyDayKey(timestampMs: number, timeZone: string = 'UTC'): string {
  const safeNow = assertValidTimestamp(timestampMs);
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const parts = formatter.formatToParts(new Date(safeNow));
  const year = parts.find((part) => part.type === 'year')?.value ?? '1970';
  const month = parts.find((part) => part.type === 'month')?.value ?? '01';
  const day = parts.find((part) => part.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function formatIntervalLabel(intervalDays: number, dueAt: number, nowMs: number): string {
  if (!Number.isFinite(intervalDays) || intervalDays < 0 || !Number.isFinite(dueAt)) {
    return '10m';
  }
  const safeNow = Number.isFinite(nowMs) ? nowMs : dueAt;
  const deltaMs = Math.max(0, dueAt - safeNow);
  if (intervalDays === 0) {
    const minutes = Math.max(1, Math.round(deltaMs / MS_PER_MINUTE));
    return `${minutes}m`;
  }
  if (intervalDays < 1) {
    const hours = Math.max(1, Math.round(deltaMs / MS_PER_HOUR));
    return `${hours}h`;
  }
  return `${Math.round(intervalDays)}d`;
}
