import { useState } from 'react';
import { Eye, EyeOff, Layers, RotateCcw, Sparkles } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { getButtonClasses } from '@/components/ui/buttonStyles';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { REVIEW_RATINGS } from '@/constants/studyOptions';
import { usePreferences } from '@/hooks/usePreferences';
import type { CardDirection, ReviewRating, SessionMode } from '@/types/foundation';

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

export function StudyPage() {
  const { preferences } = usePreferences();
  const [searchParams] = useSearchParams();
  const initialMode: SessionMode = searchParams.get('mode') === 'new' ? 'new' : 'due';

  const [sessionMode, setSessionMode] = useState<SessionMode>(initialMode);
  const [direction, setDirection] = useState<CardDirection>(preferences.cardDirection);
  const [showLayoutPreview, setShowLayoutPreview] = useState(false);
  const [previewRevealed, setPreviewRevealed] = useState(false);
  const [lastPreviewRating, setLastPreviewRating] = useState<ReviewRating | null>(null);

  const handleDirectionChange = (nextDirection: CardDirection) => {
    setDirection(nextDirection);
    setPreviewRevealed(false);
    setLastPreviewRating(null);
  };

  const handleModeChange = (nextMode: SessionMode) => {
    setSessionMode(nextMode);
    setPreviewRevealed(false);
    setLastPreviewRating(null);
  };

  const toggleLayoutPreview = () => {
    setShowLayoutPreview((current) => !current);
    setPreviewRevealed(false);
    setLastPreviewRating(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Flashcard Session"
        title="Study"
        description="Practice recall in both Japanese → English and English → Japanese directions. Spaced-repetition scheduling activates once the database and scheduler phases are connected."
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
            <p className="font-medium text-ink">Queue: 0 cards</p>
            <p>{sessionMode === 'due' ? 'Due-review queue' : 'New-word queue'}</p>
          </div>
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
        </div>
      </Card>

      {showLayoutPreview ? (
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
                <span>SRS Rating controls (engine connects in Phase 7)</span>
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
            description="Your study queue is currently empty because no verified N5 or N4 dataset has been imported yet, and the deterministic spaced-repetition scheduler will be added in Phase 7."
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
            <h2 className="text-sm font-semibold text-ink">Planned rating controls</h2>
            <p className="text-xs leading-relaxed text-ink-muted">
              Each completed card uses four recall ratings stored locally in IndexedDB. Buttons are
              disabled until a study queue is active.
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
