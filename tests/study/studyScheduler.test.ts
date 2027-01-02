import { describe, expect, it } from 'vitest';
import {
  AGAIN_RELEARNING_MINUTES,
  DEFAULT_EASE,
  EASY_FIRST_INTERVAL_DAYS,
  GOOD_FIRST_INTERVAL_DAYS,
  GOOD_SECOND_INTERVAL_DAYS,
  HARD_FIRST_INTERVAL_DAYS,
  MAX_EASE,
  MAX_INTERVAL_DAYS,
  MIN_EASE,
  MS_PER_DAY,
  MS_PER_HOUR,
  MS_PER_MINUTE,
  createSrsScheduler,
  formatIntervalLabel,
  getStudyDayKey,
  inspectAndNormalizeReviewState,
  isReviewDue,
  scheduleFlashcardReview,
} from '@/services/studyScheduler';
import type { ReviewState } from '@/types/vocabulary';

const BASE_TIME = Date.UTC(2027, 0, 15, 12, 0, 0); // 2027-01-15T12:00:00Z

describe('studyScheduler (Phase 7 deterministic SRS)', () => {
  it('handles first review deterministically across Again, Hard, Good, and Easy', () => {
    const again = scheduleFlashcardReview('lex-1', null, 'again', BASE_TIME);
    expect(again).toEqual({
      lexemeId: 'lex-1',
      status: 'learning',
      dueAt: BASE_TIME + AGAIN_RELEARNING_MINUTES * MS_PER_MINUTE,
      intervalDays: 0,
      ease: 2.3,
      repetitions: 0,
      lapses: 0,
      lastReviewedAt: BASE_TIME,
      lastRating: 'again',
    });

    const hard = scheduleFlashcardReview('lex-1', null, 'hard', BASE_TIME);
    expect(hard).toEqual({
      lexemeId: 'lex-1',
      status: 'learning',
      dueAt: BASE_TIME + HARD_FIRST_INTERVAL_DAYS * MS_PER_DAY,
      intervalDays: 0.5,
      ease: 2.35,
      repetitions: 1,
      lapses: 0,
      lastReviewedAt: BASE_TIME,
      lastRating: 'hard',
    });

    const good = scheduleFlashcardReview('lex-1', null, 'good', BASE_TIME);
    expect(good).toEqual({
      lexemeId: 'lex-1',
      status: 'review',
      dueAt: BASE_TIME + GOOD_FIRST_INTERVAL_DAYS * MS_PER_DAY,
      intervalDays: 1,
      ease: DEFAULT_EASE,
      repetitions: 1,
      lapses: 0,
      lastReviewedAt: BASE_TIME,
      lastRating: 'good',
    });

    const easy = scheduleFlashcardReview('lex-1', null, 'easy', BASE_TIME);
    expect(easy).toEqual({
      lexemeId: 'lex-1',
      status: 'review',
      dueAt: BASE_TIME + EASY_FIRST_INTERVAL_DAYS * MS_PER_DAY,
      intervalDays: 4,
      ease: 2.65,
      repetitions: 1,
      lapses: 0,
      lastReviewedAt: BASE_TIME,
      lastRating: 'easy',
    });
  });

  it('grows intervals across repeated successful reviews and clamps ease and interval bounds', () => {
    let now = BASE_TIME;
    const scheduler = createSrsScheduler({ nowMs: () => now });

    // Good progression: 1d -> 3d -> 8d -> 20d -> 50d
    let state = scheduler.schedule('lex-good', null, 'good');
    expect(state.intervalDays).toBe(GOOD_FIRST_INTERVAL_DAYS);

    now = state.dueAt;
    state = scheduler.schedule('lex-good', state, 'good');
    expect(state.intervalDays).toBe(GOOD_SECOND_INTERVAL_DAYS);
    expect(state.repetitions).toBe(2);

    now = state.dueAt;
    state = scheduler.schedule('lex-good', state, 'good');
    expect(state.intervalDays).toBe(8); // round(3 * 2.5) = 8
    expect(state.repetitions).toBe(3);

    now = state.dueAt;
    state = scheduler.schedule('lex-good', state, 'good');
    expect(state.intervalDays).toBe(20); // round(8 * 2.5) = 20
    expect(state.ease).toBe(DEFAULT_EASE);

    // Repeated Easy ratings hit MAX_EASE and MAX_INTERVAL_DAYS caps cleanly.
    let easyState: ReviewState | null = null;
    for (let i = 0; i < 20; i += 1) {
      easyState = scheduleFlashcardReview(
        'lex-easy',
        easyState,
        'easy',
        BASE_TIME + i * MS_PER_DAY,
      );
    }
    expect(easyState?.ease).toBe(MAX_EASE);
    expect(easyState?.intervalDays).toBe(MAX_INTERVAL_DAYS);
    expect(Number.isFinite(easyState?.dueAt)).toBe(true);

    // Repeated Hard ratings hit MIN_EASE floor cleanly.
    let hardState: ReviewState | null = null;
    for (let i = 0; i < 15; i += 1) {
      hardState = scheduleFlashcardReview(
        'lex-hard',
        hardState,
        'hard',
        BASE_TIME + i * MS_PER_DAY,
      );
    }
    expect(hardState?.ease).toBe(MIN_EASE);
    expect(hardState?.status).toBe('review');
  });

  it('tracks lapses accurately and recovers after a lapse', () => {
    // First-ever Again on a brand-new card does not count as a lapse.
    const firstAgain = scheduleFlashcardReview('lex-lapse', null, 'again', BASE_TIME);
    expect(firstAgain.lapses).toBe(0);
    expect(firstAgain.repetitions).toBe(0);

    // Mature review card lapsed by Again increments lapses and resets repetitions.
    const reviewCard: ReviewState = {
      lexemeId: 'lex-lapse',
      status: 'review',
      dueAt: BASE_TIME,
      intervalDays: 10,
      ease: 2.5,
      repetitions: 3,
      lapses: 0,
    };
    const lapsed = scheduleFlashcardReview('lex-lapse', reviewCard, 'again', BASE_TIME);
    expect(lapsed.status).toBe('learning');
    expect(lapsed.intervalDays).toBe(0);
    expect(lapsed.repetitions).toBe(0);
    expect(lapsed.lapses).toBe(1);
    expect(lapsed.ease).toBe(2.3);
    expect(lapsed.dueAt).toBe(BASE_TIME + 10 * MS_PER_MINUTE);

    // Again on a 'known' word also counts as a lapse.
    const knownCard: ReviewState = {
      lexemeId: 'lex-known',
      status: 'known',
      dueAt: BASE_TIME,
      intervalDays: 30,
      ease: 2.5,
      repetitions: 0,
      lapses: 1,
    };
    const lapsedKnown = scheduleFlashcardReview('lex-known', knownCard, 'again', BASE_TIME);
    expect(lapsedKnown.lapses).toBe(2);

    // Successful re-review moves card back into review while preserving lapse count.
    const recovered = scheduleFlashcardReview('lex-lapse', lapsed, 'good', lapsed.dueAt);
    expect(recovered.status).toBe('review');
    expect(recovered.intervalDays).toBe(1);
    expect(recovered.repetitions).toBe(1);
    expect(recovered.lapses).toBe(1);
  });

  it('uses injectable clock and supports explicit timestamp override', () => {
    let fakeNow = Date.UTC(2027, 2, 1, 9, 0, 0);
    const scheduler = createSrsScheduler({ nowMs: () => fakeNow });

    const first = scheduler.schedule('lex-clock', null, 'good');
    expect(first.lastReviewedAt).toBe(fakeNow);
    expect(first.dueAt).toBe(fakeNow + MS_PER_DAY);

    fakeNow += 5 * MS_PER_HOUR;
    const override = fakeNow + 2 * MS_PER_DAY;
    const second = scheduler.schedule('lex-clock', first, 'good', override);
    expect(second.lastReviewedAt).toBe(override);
    expect(second.dueAt).toBe(override + 3 * MS_PER_DAY);
  });

  it('evaluates due dates and timezone/DST boundaries deterministically', () => {
    const dueState: ReviewState = {
      lexemeId: 'lex-due',
      status: 'review',
      dueAt: BASE_TIME,
      intervalDays: 1,
      ease: 2.5,
      repetitions: 1,
      lapses: 0,
    };
    expect(isReviewDue(dueState, BASE_TIME - 1)).toBe(false);
    expect(isReviewDue(dueState, BASE_TIME)).toBe(true);
    expect(isReviewDue(dueState, BASE_TIME + 1)).toBe(true);

    expect(isReviewDue({ ...dueState, status: 'new' }, BASE_TIME + MS_PER_DAY)).toBe(false);
    expect(isReviewDue({ ...dueState, status: 'suspended' }, BASE_TIME + MS_PER_DAY)).toBe(false);
    expect(isReviewDue(null, BASE_TIME)).toBe(false);

    // Same instant falls on different calendar days across UTC, Asia/Tokyo, and America/New_York.
    const lateUtc = Date.UTC(2027, 0, 15, 22, 30, 0); // 2027-01-15 22:30Z
    expect(getStudyDayKey(lateUtc, 'UTC')).toBe('2027-01-15');
    expect(getStudyDayKey(lateUtc, 'Asia/Tokyo')).toBe('2027-01-16'); // JST = UTC+9 -> 07:30 next day
    expect(getStudyDayKey(lateUtc, 'America/New_York')).toBe('2027-01-15'); // EST = UTC-5 -> 17:30

    // Across US spring-forward DST boundary (2027-03-14), elapsed ms scheduling does not drift.
    const beforeDst = Date.UTC(2027, 2, 14, 6, 30, 0); // 01:30 EST before jump
    const scheduled = scheduleFlashcardReview('lex-dst', null, 'good', beforeDst);
    expect(scheduled.dueAt - beforeDst).toBe(MS_PER_DAY);
  });

  it('recovers deterministically from corrupted or invalid review states and rejects invalid clock', () => {
    const corrupted = {
      lexemeId: 'wrong-id',
      status: 'corrupt-status' as ReviewState['status'],
      dueAt: Number.NaN,
      intervalDays: -42,
      ease: Number.POSITIVE_INFINITY,
      repetitions: -3.7,
      lapses: 2.9,
      lastReviewedAt: -100,
    } as ReviewState;

    const inspected = inspectAndNormalizeReviewState('lex-safe', corrupted, BASE_TIME);
    expect(inspected.recovered).toBe(true);
    expect(inspected.issues.length).toBeGreaterThanOrEqual(6);
    expect(inspected.state).toEqual({
      lexemeId: 'lex-safe',
      status: 'new',
      dueAt: BASE_TIME,
      intervalDays: 0,
      ease: DEFAULT_EASE,
      repetitions: 0,
      lapses: 2,
    });

    // Scheduling directly from corrupted state yields a clean, valid ReviewState.
    const next = scheduleFlashcardReview('lex-safe', corrupted, 'good', BASE_TIME);
    expect(next).toEqual({
      lexemeId: 'lex-safe',
      status: 'review',
      dueAt: BASE_TIME + MS_PER_DAY,
      intervalDays: 1,
      ease: DEFAULT_EASE,
      repetitions: 1,
      lapses: 2,
      lastReviewedAt: BASE_TIME,
      lastRating: 'good',
    });

    // Invalid clock throws RangeError instead of persisting NaN/negative timestamps.
    expect(() => scheduleFlashcardReview('lex-safe', null, 'good', Number.NaN)).toThrow(RangeError);
    expect(() => scheduleFlashcardReview('lex-safe', null, 'good', -5)).toThrow(RangeError);
  });

  it('formats interval labels clearly for minutes, hours, days, and invalid values', () => {
    expect(formatIntervalLabel(0, BASE_TIME + 10 * MS_PER_MINUTE, BASE_TIME)).toBe('10m');
    expect(formatIntervalLabel(0.5, BASE_TIME + 12 * MS_PER_HOUR, BASE_TIME)).toBe('12h');
    expect(formatIntervalLabel(3, BASE_TIME + 3 * MS_PER_DAY, BASE_TIME)).toBe('3d');
    expect(formatIntervalLabel(Number.NaN, Number.NaN, BASE_TIME)).toBe('10m');
  });
});
