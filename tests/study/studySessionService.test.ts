import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { NihongoPathDatabase } from '@/db/nihongoDb';
import {
  getReviewState,
  listReviewLogsForLexeme,
  saveReviewState,
} from '@/services/reviewRepository';
import { MS_PER_DAY, MS_PER_MINUTE, scheduleFlashcardReview } from '@/services/studyScheduler';
import { loadStudyQueue, submitFlashcardRating } from '@/services/studySessionService';
import { upsertCatalogMetadata } from '@/services/vocabularyRepository';
import { SYNTHETIC_STUDY_CATALOG } from '../fixtures/studyFixtures';

const createdDbNames: string[] = [];

function createTestDb(): NihongoPathDatabase {
  const name = `nihongo-study-svc-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  createdDbNames.push(name);
  return new NihongoPathDatabase(name);
}

afterEach(async () => {
  while (createdDbNames.length > 0) {
    const name = createdDbNames.pop();
    if (name) {
      await Dexie.delete(name);
    }
  }
});

describe('studyScheduler and studySessionService', () => {
  it('computes deterministic schedules across Again, Hard, Good, and Easy', () => {
    const now = 1_750_000_000_000;

    const again = scheduleFlashcardReview('lex-1', null, 'again', now);
    expect(again.status).toBe('learning');
    expect(again.dueAt).toBe(now + 10 * MS_PER_MINUTE);
    expect(again.repetitions).toBe(0);

    const hard = scheduleFlashcardReview('lex-1', null, 'hard', now);
    expect(hard.intervalDays).toBe(0.5);
    expect(hard.repetitions).toBe(1);

    const good1 = scheduleFlashcardReview('lex-1', null, 'good', now);
    expect(good1.status).toBe('review');
    expect(good1.intervalDays).toBe(1);
    expect(good1.dueAt).toBe(now + MS_PER_DAY);

    const good2 = scheduleFlashcardReview('lex-1', good1, 'good', now + MS_PER_DAY);
    expect(good2.intervalDays).toBe(3);

    const lapsed = scheduleFlashcardReview('lex-1', good2, 'again', now + 4 * MS_PER_DAY);
    expect(lapsed.lapses).toBe(1);
    expect(lapsed.repetitions).toBe(0);

    const easy = scheduleFlashcardReview('lex-1', null, 'easy', now);
    expect(easy.intervalDays).toBe(4);
    expect(easy.ease).toBeGreaterThan(2.5);
  });

  it('loads scoped due/new queues excluding unverified entries and persists ratings atomically', async () => {
    const db = createTestDb();
    await upsertCatalogMetadata(db, SYNTHETIC_STUDY_CATALOG);

    const nowMs = 1_750_000_000_000;

    // Seed lex-study-1 as due earlier, lex-study-3 as due in the future, lex-study-2 as untouched new.
    await saveReviewState(db, {
      lexemeId: 'lex-study-1',
      status: 'review',
      dueAt: nowMs - 5000,
      intervalDays: 1,
      ease: 2.5,
      repetitions: 1,
      lapses: 0,
    });
    await saveReviewState(db, {
      lexemeId: 'lex-study-3',
      status: 'review',
      dueAt: nowMs + 100_000,
      intervalDays: 3,
      ease: 2.5,
      repetitions: 2,
      lapses: 0,
    });

    const dueQueue = await loadStudyQueue(db, {
      mode: 'due',
      levelScope: 'ALL',
      nowMs,
    });
    expect(dueQueue.map((c) => c.lexemeId)).toEqual(['lex-study-1']);

    const newN5Queue = await loadStudyQueue(db, {
      mode: 'new',
      levelScope: 'N5',
      limit: 10,
      nowMs,
    });
    // Excludes lex-study-1 (already in review), lex-study-3 (N4), and lex-study-unverified.
    expect(newN5Queue.map((c) => c.lexemeId)).toEqual(['lex-study-2']);

    // Rate the due card with en-ja direction and verify persistence.
    const result = await submitFlashcardRating(db, {
      card: dueQueue[0]!,
      rating: 'good',
      direction: 'en-ja',
      nowMs,
    });
    expect(result.nextState.repetitions).toBe(2);
    expect(result.log.direction).toBe('en-ja');

    const storedState = await getReviewState(db, 'lex-study-1');
    expect(storedState?.repetitions).toBe(2);
    const storedLogs = await listReviewLogsForLexeme(db, 'lex-study-1');
    expect(storedLogs).toHaveLength(1);
    expect(storedLogs[0]?.rating).toBe('good');
    expect(storedLogs[0]?.direction).toBe('en-ja');

    db.close();
  });
});
