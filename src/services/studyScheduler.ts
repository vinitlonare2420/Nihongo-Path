import type { ReviewRating } from '@/types/foundation';
import type { ReviewState } from '@/types/vocabulary';

export const MS_PER_MINUTE = 60_000;
export const MS_PER_DAY = 86_400_000;
export const DEFAULT_EASE = 2.5;
export const MIN_EASE = 1.3;

export type StudySchedulerFn = (
  lexemeId: string,
  previousState: ReviewState | null,
  rating: ReviewRating,
  nowMs: number,
) => ReviewState;

function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Isolated deterministic review scheduler used by Flashcard sessions.
 * Phase 7 expands this contract with full SRS boundary rules, timezone tests, and recovery.
 */
export const scheduleFlashcardReview: StudySchedulerFn = (
  lexemeId,
  previousState,
  rating,
  nowMs,
) => {
  const prevEase = previousState?.ease ?? DEFAULT_EASE;
  const prevReps = previousState?.repetitions ?? 0;
  const prevLapses = previousState?.lapses ?? 0;
  const prevInterval = previousState?.intervalDays ?? 0;

  if (rating === 'again') {
    return {
      lexemeId,
      status: 'learning',
      dueAt: nowMs + 10 * MS_PER_MINUTE,
      intervalDays: 0,
      ease: Math.max(MIN_EASE, roundOneDecimal(prevEase - 0.2)),
      repetitions: 0,
      lapses: prevReps > 0 || previousState?.status === 'review' ? prevLapses + 1 : prevLapses,
      lastReviewedAt: nowMs,
      lastRating: 'again',
    };
  }

  if (rating === 'hard') {
    const intervalDays =
      prevReps === 0 ? 0.5 : Math.max(1, roundOneDecimal(Math.max(1, prevInterval) * 1.2));
    return {
      lexemeId,
      status: prevReps >= 1 ? 'review' : 'learning',
      dueAt: nowMs + Math.round(intervalDays * MS_PER_DAY),
      intervalDays,
      ease: Math.max(MIN_EASE, roundOneDecimal(prevEase - 0.15)),
      repetitions: prevReps + 1,
      lapses: prevLapses,
      lastReviewedAt: nowMs,
      lastRating: 'hard',
    };
  }

  if (rating === 'good') {
    const intervalDays =
      prevReps === 0
        ? 1
        : prevReps === 1
          ? 3
          : Math.max(3, Math.round(Math.max(1, prevInterval) * prevEase));
    return {
      lexemeId,
      status: 'review',
      dueAt: nowMs + intervalDays * MS_PER_DAY,
      intervalDays,
      ease: prevEase,
      repetitions: prevReps + 1,
      lapses: prevLapses,
      lastReviewedAt: nowMs,
      lastRating: 'good',
    };
  }

  // Easy rating
  const intervalDays =
    prevReps === 0 ? 4 : Math.max(4, Math.round(Math.max(1, prevInterval) * prevEase * 1.3));
  return {
    lexemeId,
    status: 'review',
    dueAt: nowMs + intervalDays * MS_PER_DAY,
    intervalDays,
    ease: roundOneDecimal(prevEase + 0.15),
    repetitions: prevReps + 1,
    lapses: prevLapses,
    lastReviewedAt: nowMs,
    lastRating: 'easy',
  };
};

export function formatIntervalLabel(intervalDays: number, dueAt: number, nowMs: number): string {
  const deltaMs = Math.max(0, dueAt - nowMs);
  if (intervalDays === 0) {
    const minutes = Math.max(1, Math.round(deltaMs / MS_PER_MINUTE));
    return `${minutes}m`;
  }
  if (intervalDays < 1) {
    const hours = Math.max(1, Math.round(deltaMs / 3_600_000));
    return `${hours}h`;
  }
  return `${Math.round(intervalDays)}d`;
}
