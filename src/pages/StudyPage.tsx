import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  ExternalLink,
  Layers,
  LogOut,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { getButtonClasses } from '@/components/ui/buttonStyles';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { REVIEW_RATINGS } from '@/constants/studyOptions';
import { getSharedDatabase, type NihongoPathDatabase } from '@/db/nihongoDb';
import { usePreferences } from '@/hooks/usePreferences';
import {
  formatIntervalLabel,
  scheduleFlashcardReview,
  type StudySchedulerFn,
} from '@/services/studyScheduler';
import {
  loadStudyQueue,
  submitFlashcardRating,
  type StudyCardItem,
} from '@/services/studySessionService';
import type { CardDirection, ReviewRating, SessionMode } from '@/types/foundation';

interface StudyPageProps {
  database?: NihongoPathDatabase;
  nowProvider?: () => number;
  scheduler?: StudySchedulerFn;
}

type RatingCounts = Record<ReviewRating, number>;

const EMPTY_COUNTS: RatingCounts = {
  again: 0,
  hard: 0,
  good: 0,
  easy: 0,
};

const SESSION_MODE_OPTIONS: ReadonlyArray<{ value: SessionMode; label: string }> = [
  { value: 'due', label: 'Due reviews' },
  { value: 'new', label: 'New words' },
];

const DIRECTION_SEGMENT_OPTIONS: ReadonlyArray<{ value: CardDirection; label: string }> = [
  { value: 'ja-en', label: 'Japanese → English' },
  { value: 'en-ja', label: 'English → Japanese' },
];

const RATING_STYLES: Record<ReviewRating, string> = {
  again: 'border-danger/35 bg-danger/10 text-danger hover:bg-danger/15',
  hard: 'border-warning/35 bg-warning/10 text-warning hover:bg-warning/15',
  good: 'border-accent/35 bg-accent/10 text-accent hover:bg-accent/15',
  easy: 'border-success/35 bg-success/10 text-success hover:bg-success/15',
};

function isInteractiveElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  if (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    tag === 'BUTTON' ||
    tag === 'A'
  ) {
    return true;
  }
  return target.closest('button, a, [role="radio"]') !== null;
}

export function StudyPage({ database, nowProvider, scheduler }: StudyPageProps) {
  const db = useMemo(() => database ?? getSharedDatabase(), [database]);
  const { preferences } = usePreferences();
  const [searchParams] = useSearchParams();
  const initialMode: SessionMode = searchParams.get('mode') === 'new' ? 'new' : 'due';

  const [sessionMode, setSessionMode] = useState<SessionMode>(initialMode);
  const [direction, setDirection] = useState<CardDirection>(preferences.cardDirection);
  const [reloadToken, setReloadToken] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [queue, setQueue] = useState<StudyCardItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [ratingCounts, setRatingCounts] = useState<RatingCounts>(EMPTY_COUNTS);
  const [sessionEndedEarly, setSessionEndedEarly] = useState(false);
  const [pendingAction, setPendingAction] = useState<{
    label: string;
    run: () => void;
  } | null>(null);

  // Structural layout preview state when no vocabulary cards are queued.
  const [showLayoutPreview, setShowLayoutPreview] = useState(false);
  const [previewRevealed, setPreviewRevealed] = useState(false);
  const [lastPreviewRating, setLastPreviewRating] = useState<ReviewRating | null>(null);

  const getNowMs = useCallback(() => (nowProvider ? nowProvider() : Date.now()), [nowProvider]);
  const activeScheduler = scheduler ?? scheduleFlashcardReview;

  const totalReviewed =
    ratingCounts.again + ratingCounts.hard + ratingCounts.good + ratingCounts.easy;
  const activeCard = currentIndex < queue.length ? queue[currentIndex] : undefined;
  const isSessionComplete =
    !isLoading && queue.length > 0 && (currentIndex >= queue.length || sessionEndedEarly);
  const hasPendingProgress = totalReviewed > 0 && !isSessionComplete && queue.length > 0;

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setErrorMessage(null);

    void loadStudyQueue(db, {
      mode: sessionMode,
      levelScope: preferences.defaultLevel,
      limit: sessionMode === 'new' ? preferences.dailyNewWordTarget : undefined,
      nowMs: getNowMs(),
    })
      .then((cards) => {
        if (active) {
          setQueue(cards);
          setCurrentIndex(0);
          setRevealed(false);
          setRatingCounts(EMPTY_COUNTS);
          setSessionEndedEarly(false);
          setPendingAction(null);
          setIsLoading(false);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : 'Unable to load study session queue.',
          );
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [
    db,
    sessionMode,
    preferences.defaultLevel,
    preferences.dailyNewWordTarget,
    reloadToken,
    getNowMs,
  ]);

  const requestGuardedAction = (label: string, action: () => void) => {
    if (hasPendingProgress) {
      setPendingAction({ label, run: action });
      return;
    }
    action();
  };

  const handleModeChange = (nextMode: SessionMode) => {
    if (nextMode === sessionMode) return;
    requestGuardedAction(`switch to ${nextMode === 'due' ? 'Due reviews' : 'New words'}`, () => {
      setSessionMode(nextMode);
      setPreviewRevealed(false);
      setLastPreviewRating(null);
    });
  };

  const handleDirectionChange = (nextDirection: CardDirection) => {
    if (nextDirection === direction) return;
    requestGuardedAction(
      `switch direction to ${nextDirection === 'ja-en' ? 'Japanese → English' : 'English → Japanese'}`,
      () => {
        setDirection(nextDirection);
        setRevealed(false);
        setPreviewRevealed(false);
        setLastPreviewRating(null);
      },
    );
  };

  const handleRate = useCallback(
    async (rating: ReviewRating) => {
      if (!activeCard || !revealed || isSubmitting) {
        return;
      }

      setIsSubmitting(true);
      setErrorMessage(null);
      try {
        await submitFlashcardRating(db, {
          card: activeCard,
          rating,
          direction,
          nowMs: getNowMs(),
          scheduler: activeScheduler,
        });
        setRatingCounts((prev) => ({
          ...prev,
          [rating]: prev[rating] + 1,
        }));
        setCurrentIndex((prev) => prev + 1);
        setRevealed(false);
      } catch (error: unknown) {
        setErrorMessage(
          error instanceof Error ? error.message : 'Unable to save review progress locally.',
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [activeCard, revealed, isSubmitting, db, direction, getNowMs, activeScheduler],
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        !activeCard ||
        isSessionComplete ||
        pendingAction !== null ||
        isSubmitting ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      ) {
        return;
      }

      if (!revealed) {
        if ((event.key === ' ' || event.key === 'Enter') && !isInteractiveElement(event.target)) {
          event.preventDefault();
          setRevealed(true);
        }
        return;
      }

      if (event.key === '1') {
        event.preventDefault();
        void handleRate('again');
      } else if (event.key === '2') {
        event.preventDefault();
        void handleRate('hard');
      } else if (event.key === '3') {
        event.preventDefault();
        void handleRate('good');
      } else if (event.key === '4') {
        event.preventDefault();
        void handleRate('easy');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeCard, isSessionComplete, pendingAction, isSubmitting, revealed, handleRate]);

  const toggleLayoutPreview = () => {
    setShowLayoutPreview((current) => !current);
    setPreviewRevealed(false);
    setLastPreviewRating(null);
  };

  const previewNowMs = getNowMs();
  const intervalHints: Record<ReviewRating, string> | null = useMemo(() => {
    if (!activeCard) return null;
    const hints = {} as Record<ReviewRating, string>;
    for (const item of REVIEW_RATINGS) {
      const predicted = activeScheduler(
        activeCard.lexemeId,
        activeCard.reviewState,
        item.rating,
        previewNowMs,
      );
      hints[item.rating] = formatIntervalLabel(
        predicted.intervalDays,
        predicted.dueAt,
        previewNowMs,
      );
    }
    return hints;
  }, [activeCard, activeScheduler, previewNowMs]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Flashcard Session"
        title="Study"
        description="Practice active recall in Japanese → English and English → Japanese directions. Every rating saves immediately to local IndexedDB."
        actions={
          <Badge variant={preferences.defaultLevel === 'N4' ? 'n4' : 'n5'}>
            Scope: {preferences.defaultLevel === 'ALL' ? 'N5 + N4' : preferences.defaultLevel}
          </Badge>
        }
      />

      <Card className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Session mode
            </span>
            <SegmentedControl
              label="Study session mode"
              value={sessionMode}
              options={SESSION_MODE_OPTIONS}
              onChange={handleModeChange}
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Card direction
            </span>
            <SegmentedControl
              label="Flashcard direction"
              value={direction}
              options={DIRECTION_SEGMENT_OPTIONS}
              onChange={handleDirectionChange}
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border pt-3 lg:border-t-0 lg:pt-0">
          <div className="text-xs text-ink-muted">
            <p className="font-medium text-ink tabular-nums">
              Queue: {queue.length} {queue.length === 1 ? 'card' : 'cards'}
            </p>
            <p>{sessionMode === 'due' ? 'Due-review queue' : 'New-word queue'}</p>
          </div>
          {queue.length > 0 && !isSessionComplete ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                requestGuardedAction('end this study session', () => {
                  setSessionEndedEarly(true);
                })
              }
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>End session</span>
            </Button>
          ) : queue.length === 0 && !isLoading ? (
            <Button variant="outline" size="sm" onClick={toggleLayoutPreview}>
              {showLayoutPreview ? (
                <>
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                  <span>Hide layout preview</span>
                </>
              ) : (
                <>
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  <span>Preview card layout</span>
                </>
              )}
            </Button>
          ) : null}
        </div>
      </Card>

      {pendingAction ? (
        <div
          role="dialog"
          aria-modal="false"
          aria-label="Confirm leaving active study session"
          className="mx-auto max-w-2xl rounded-2xl border border-warning/40 bg-warning/10 p-4 sm:p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-ink">Leave current study session?</h2>
              <p className="text-xs leading-relaxed text-ink-muted">
                Your {totalReviewed} completed {totalReviewed === 1 ? 'review is' : 'reviews are'}{' '}
                already saved locally. Confirm to {pendingAction.label}.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => setPendingAction(null)}>
                <span>Keep studying</span>
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  const fn = pendingAction.run;
                  setPendingAction(null);
                  fn();
                }}
              >
                <span>Confirm exit</span>
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {errorMessage ? (
        <div className="mx-auto max-w-2xl">
          <EmptyState
            icon={AlertCircle}
            title="Study session error"
            description={errorMessage}
            action={
              <Button variant="secondary" onClick={() => setReloadToken((value) => value + 1)}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reload queue</span>
              </Button>
            }
          />
        </div>
      ) : isLoading ? (
        <div role="status" aria-live="polite" className="mx-auto max-w-2xl space-y-4">
          <p className="text-xs font-medium text-ink-muted">Loading flashcard queue...</p>
          <div className="h-64 animate-pulse rounded-2xl border border-border bg-surface/80 motion-reduce:animate-none" />
        </div>
      ) : isSessionComplete ? (
        <div className="mx-auto max-w-2xl">
          <Card className="space-y-6 p-6 sm:p-8">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-success/15 text-success">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2 className="text-xl font-semibold text-ink">
                  {sessionEndedEarly ? 'Session paused' : 'Session complete'}
                </h2>
                <p className="text-sm text-ink-muted">
                  Reviewed{' '}
                  <span className="font-semibold text-ink tabular-nums">{totalReviewed}</span> of{' '}
                  <span className="font-semibold text-ink tabular-nums">{queue.length}</span> queued{' '}
                  {queue.length === 1 ? 'card' : 'cards'} (
                  {direction === 'ja-en' ? 'Japanese → English' : 'English → Japanese'}).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {REVIEW_RATINGS.map((item) => (
                <div
                  key={item.rating}
                  className="rounded-xl border border-border bg-canvas px-3 py-3 text-center"
                >
                  <p className="text-xs font-medium text-ink-muted">{item.label}</p>
                  <p className="mt-1 text-2xl font-semibold text-ink tabular-nums">
                    {ratingCounts[item.rating]}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 border-t border-border pt-4">
              <Button variant="primary" onClick={() => setReloadToken((value) => value + 1)}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Load next cards</span>
              </Button>
              <Button
                variant="secondary"
                onClick={() => setSessionMode(sessionMode === 'due' ? 'new' : 'due')}
              >
                <span>
                  Switch to {sessionMode === 'due' ? 'New-word session' : 'Due-review session'}
                </span>
              </Button>
              <Link to="/" className={getButtonClasses('outline', 'md')}>
                <span>Back to Home</span>
              </Link>
            </div>
          </Card>
        </div>
      ) : activeCard ? (
        <div className="mx-auto max-w-2xl space-y-5">
          <ProgressBar
            label={`Card ${currentIndex + 1} of ${queue.length}`}
            value={currentIndex}
            max={queue.length}
            showValueText={`${totalReviewed} reviewed`}
            tone="accent"
          />

          <Card className="space-y-6 p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
              <div className="flex flex-wrap items-center gap-2">
                {activeCard.recommendedLevel ? (
                  <Badge variant={activeCard.recommendedLevel === 'N5' ? 'n5' : 'n4'}>
                    {activeCard.recommendedLevel}
                  </Badge>
                ) : null}
                <Badge variant="neutral">{sessionMode === 'due' ? 'Due review' : 'New word'}</Badge>
              </div>
              <span className="text-xs font-medium text-ink-muted">
                {direction === 'ja-en' ? 'Japanese → English' : 'English → Japanese'}
              </span>
            </div>

            {/* Prompt side */}
            <div className="flex min-h-[170px] flex-col items-center justify-center rounded-2xl border border-border bg-surface-subtle/60 px-6 py-8 text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">
                Prompt
              </p>

              {direction === 'ja-en' ? (
                <div className="mt-3 space-y-2">
                  <p className="font-jp text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                    {activeCard.primaryForm}
                  </p>
                  {preferences.furigana === 'always' &&
                  activeCard.primaryReading &&
                  activeCard.primaryReading !== activeCard.primaryForm ? (
                    <p className="font-jp text-lg text-ink-muted">{activeCard.primaryReading}</p>
                  ) : null}
                </div>
              ) : (
                <div className="mt-3 space-y-2">
                  <p className="text-xl font-semibold text-ink sm:text-2xl">
                    {activeCard.glosses.join('; ')}
                  </p>
                  {activeCard.partOfSpeech.length > 0 ? (
                    <p className="text-xs text-ink-muted">{activeCard.partOfSpeech.join(', ')}</p>
                  ) : null}
                </div>
              )}
            </div>

            {revealed ? (
              <div className="space-y-4 rounded-2xl border border-border bg-canvas p-5 transition-opacity duration-200 motion-reduce:transition-none">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                    Answer
                  </p>
                  <Link
                    to={`/vocabulary/${encodeURIComponent(activeCard.lexemeId)}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <span>Word details</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                {direction === 'ja-en' ? (
                  <div className="space-y-2">
                    {preferences.furigana !== 'off' &&
                    activeCard.primaryReading &&
                    activeCard.primaryReading !== activeCard.primaryForm ? (
                      <p className="font-jp text-base font-medium text-ink-muted">
                        {activeCard.primaryReading}
                      </p>
                    ) : null}
                    <p className="text-lg font-semibold text-ink sm:text-xl">
                      {activeCard.glosses.join('; ')}
                    </p>
                    {activeCard.partOfSpeech.length > 0 ? (
                      <p className="text-xs text-ink-muted">{activeCard.partOfSpeech.join(', ')}</p>
                    ) : null}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="font-jp text-2xl font-semibold text-ink sm:text-3xl">
                      {activeCard.primaryForm}
                    </p>
                    {preferences.furigana !== 'off' &&
                    activeCard.primaryReading &&
                    activeCard.primaryReading !== activeCard.primaryForm ? (
                      <p className="font-jp text-base text-ink-muted">
                        {activeCard.primaryReading}
                      </p>
                    ) : null}
                    {activeCard.alternateForms.length > 0 ? (
                      <p className="font-jp text-xs text-ink-muted">
                        Alt: {activeCard.alternateForms.join(' · ')}
                      </p>
                    ) : null}
                  </div>
                )}

                {activeCard.usageNote ? (
                  <p className="rounded-lg bg-surface-subtle px-3 py-2 text-xs text-ink-muted">
                    <span className="font-semibold text-ink">Usage note: </span>
                    {activeCard.usageNote}
                  </p>
                ) : null}

                {activeCard.sourceNames.length > 0 ? (
                  <p className="text-[11px] text-ink-muted">
                    Sources: {activeCard.sourceNames.join(', ')}
                  </p>
                ) : null}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <Button size="lg" className="w-full sm:w-auto" onClick={() => setRevealed(true)}>
                  <span>Reveal answer</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
                <p className="text-[11px] text-ink-muted">Shortcut: Space or Enter</p>
              </div>
            )}

            <div className="space-y-2 border-t border-border pt-4">
              <div className="flex items-center justify-between text-xs text-ink-muted">
                <span>Rate your recall</span>
                <span>Shortcuts: 1–4 after reveal</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {REVIEW_RATINGS.map((item) => (
                  <button
                    key={item.rating}
                    type="button"
                    disabled={!revealed || isSubmitting}
                    onClick={() => void handleRate(item.rating)}
                    className={`flex min-h-[56px] flex-col items-center justify-center rounded-xl border px-3 py-2 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45 ${RATING_STYLES[item.rating]}`}
                  >
                    <span>{item.label}</span>
                    <span className="text-[11px] font-normal opacity-85">
                      [{item.shortcut}] {intervalHints ? intervalHints[item.rating] : item.hint}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </Card>
        </div>
      ) : showLayoutPreview ? (
        <div className="mx-auto max-w-2xl space-y-5">
          <Card className="space-y-6 p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
              <div className="flex items-center gap-2">
                <Badge variant="accent">Structural preview</Badge>
                <Badge variant="neutral">{sessionMode === 'due' ? 'Due review' : 'New word'}</Badge>
              </div>
              <span className="text-xs font-medium text-ink-muted">
                {direction === 'ja-en' ? 'Japanese → English' : 'English → Japanese'}
              </span>
            </div>

            <div className="flex min-h-[180px] flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface-subtle/60 px-6 py-8 text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">
                Prompt side
              </p>
              <p className="font-jp mt-3 text-xl font-semibold text-ink sm:text-2xl">
                {direction === 'ja-en'
                  ? '[ Primary Japanese form & optional kana reading ]'
                  : '[ Primary English sense & part of speech ]'}
              </p>
              <p className="mt-2 max-w-md text-xs text-ink-muted">
                Scaffold placeholder only — no vocabulary entry is fabricated here.
              </p>
            </div>

            {previewRevealed ? (
              <div className="space-y-4 rounded-2xl border border-border bg-canvas p-5 transition-opacity duration-200 motion-reduce:transition-none">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                    Answer side
                  </p>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setPreviewRevealed(false);
                      setLastPreviewRating(null);
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hide answer</span>
                  </Button>
                </div>
                <p className="font-jp text-lg font-medium text-ink">
                  {direction === 'ja-en'
                    ? '[ English glosses, usage note, example & source attribution ]'
                    : '[ Japanese spelling, kana reading, level & source attribution ]'}
                </p>
              </div>
            ) : (
              <div className="flex justify-center">
                <Button size="lg" onClick={() => setPreviewRevealed(true)}>
                  <span>Reveal answer</span>
                </Button>
              </div>
            )}

            <div className="space-y-2 border-t border-border pt-4">
              <div className="flex items-center justify-between text-xs text-ink-muted">
                <span>Rating controls (empty-queue layout preview)</span>
                {lastPreviewRating ? (
                  <span role="status" className="font-medium text-accent">
                    Previewed rating: {lastPreviewRating.toUpperCase()}
                  </span>
                ) : null}
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {REVIEW_RATINGS.map((item) => (
                  <button
                    key={item.rating}
                    type="button"
                    disabled={!previewRevealed}
                    onClick={() => setLastPreviewRating(item.rating)}
                    className={`flex min-h-[54px] flex-col items-center justify-center rounded-xl border px-3 py-2 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45 ${RATING_STYLES[item.rating]}`}
                  >
                    <span>{item.label}</span>
                    <span className="text-[11px] font-normal opacity-80">
                      [{item.shortcut}] {item.hint}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </Card>
        </div>
      ) : (
        <div className="mx-auto max-w-2xl space-y-5">
          <EmptyState
            icon={Layers}
            title={
              sessionMode === 'due'
                ? 'No due reviews queued yet'
                : 'No new words ready to study yet'
            }
            description={
              sessionMode === 'due'
                ? 'No verified cards are currently due in your selected scope. Try switching to New-word mode or importing a curated N5/N4 dataset.'
                : 'Your new-word queue has no unstarted verified entries for the selected level. Import a curated dataset or check Due-review mode.'
            }
            note={`Selected mode: ${
              sessionMode === 'due' ? 'Due-review session' : 'New-word session'
            } · Direction: ${direction === 'ja-en' ? 'Japanese → English' : 'English → Japanese'}`}
            action={
              <>
                <Button variant="primary" onClick={toggleLayoutPreview}>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Preview card &amp; rating layout</span>
                </Button>
                <Link to="/vocabulary" className={getButtonClasses('outline', 'md')}>
                  <span>Go to vocabulary browser</span>
                </Link>
              </>
            }
          />

          <Card variant="subtle" className="space-y-3">
            <h2 className="text-sm font-semibold text-ink">Rating controls</h2>
            <p className="text-xs leading-relaxed text-ink-muted">
              Each completed card uses four recall ratings stored locally in IndexedDB. Buttons are
              disabled until a study card is revealed.
            </p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {REVIEW_RATINGS.map((item) => (
                <button
                  key={item.rating}
                  type="button"
                  disabled
                  aria-disabled="true"
                  className={`flex min-h-[52px] flex-col items-center justify-center rounded-xl border px-3 py-2 text-sm font-semibold opacity-50 ${RATING_STYLES[item.rating]}`}
                >
                  <span>{item.label}</span>
                  <span className="text-[11px] font-normal">{item.hint}</span>
                </button>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
