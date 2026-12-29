import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  Layers,
  Sparkles,
  Target,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { getButtonClasses } from '@/components/ui/buttonStyles';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { StatCard } from '@/components/ui/StatCard';
import { COVERAGE_DISCLAIMER, STUDY_LEVEL_OPTIONS } from '@/constants/studyOptions';
import { usePreferences } from '@/hooks/usePreferences';
import { createEmptyWorkspaceSnapshot, foundationDataPort } from '@/services/foundationDataPort';
import type { StudyWorkspaceSnapshot } from '@/types/foundation';

export function HomePage() {
  const { preferences, updatePreferences } = usePreferences();
  const [snapshot, setSnapshot] = useState<StudyWorkspaceSnapshot>(() =>
    createEmptyWorkspaceSnapshot(),
  );

  useEffect(() => {
    let active = true;
    void foundationDataPort.getWorkspaceSnapshot().then((nextSnapshot) => {
      if (active) {
        setSnapshot(nextSnapshot);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const { dataset, progress } = snapshot;
  const remainingWords = dataset.hasImportedData
    ? Math.max(0, dataset.totalLexemes - progress.learnedCount)
    : 0;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Welcome back · ようこそ"
        title="Your daily Japanese study path"
        description="Build steady N5 and N4 recall with local-first spaced repetition, clear provenance, and distraction-free study sessions."
        actions={
          <Badge variant="warning">
            {dataset.hasImportedData
              ? `Dataset ${dataset.datasetVersion}`
              : 'No dataset imported yet'}
          </Badge>
        }
      />

      <Card className="washi-grid relative overflow-hidden">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="accent">Local-first workspace</Badge>
              <Badge variant="n5">JLPT N5</Badge>
              <Badge variant="n4">JLPT N4</Badge>
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
                Focus level &amp; daily target
              </h2>
              <p className="max-w-prose text-sm leading-relaxed text-ink-muted">
                Choose whether today&apos;s sessions focus on N5, N4, or both levels combined. Your
                daily goal is set to{' '}
                <span className="font-semibold text-ink tabular-nums">
                  {preferences.dailyNewWordTarget} new words
                </span>{' '}
                with due reviews prioritized first.
              </p>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Active study level
              </span>
              <SegmentedControl
                label="Select JLPT study level"
                value={preferences.defaultLevel}
                options={STUDY_LEVEL_OPTIONS}
                onChange={(level) => updatePreferences({ defaultLevel: level })}
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5 lg:min-w-[300px]">
            <ProgressBar
              label="Daily progress"
              value={progress.todayNewCount}
              max={preferences.dailyNewWordTarget}
              showValueText={`${progress.todayNewCount} / ${preferences.dailyNewWordTarget} new`}
              tone="accent"
            />
            <p className="text-xs text-ink-muted">
              Due reviews completed today:{' '}
              <span className="font-semibold text-ink tabular-nums">
                {progress.todayReviewedCount}
              </span>
            </p>
            <div className="flex flex-col gap-2 pt-2 sm:flex-row lg:flex-col">
              <Link to="/study" className={getButtonClasses('primary', 'lg', 'w-full')}>
                <span>Continue studying</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/vocabulary" className={getButtonClasses('outline', 'md', 'w-full')}>
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>Browse vocabulary</span>
              </Link>
            </div>
          </div>
        </div>
      </Card>

      <section aria-labelledby="home-overview-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 id="home-overview-heading" className="text-lg font-semibold text-ink">
            Study snapshot
          </h2>
          <span className="text-xs text-ink-muted">
            {dataset.hasImportedData ? 'Live IndexedDB totals' : 'Empty-state baseline'}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard
            label="Daily learning goal"
            value={`${preferences.dailyNewWordTarget} / day`}
            helperText="Configurable anytime in Settings"
            icon={Target}
            tone="accent"
          />
          <StatCard
            label="Words learned"
            value={progress.learnedCount}
            helperText="No verified words mastered yet"
            icon={CheckCircle2}
            tone="success"
          />
          <StatCard
            label="Words remaining"
            value={dataset.hasImportedData ? remainingWords : '—'}
            helperText="Awaiting verified dataset import"
            icon={Sparkles}
          />
          <StatCard
            label="Due reviews"
            value={progress.dueCount}
            helperText="Scheduled reviews appear here"
            icon={Clock}
            tone="seal"
          />
          <StatCard
            label="Study streak"
            value={`${progress.streakDays} days`}
            helperText="Tracked locally from review history"
            icon={Flame}
            tone="seal"
          />
        </div>
      </section>

      <section aria-labelledby="quick-access-heading" className="grid gap-4 md:grid-cols-2">
        <h2 id="quick-access-heading" className="sr-only">
          Quick access
        </h2>
        <Card className="flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-accent">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
              <h3 className="text-base font-semibold text-ink">Vocabulary browser</h3>
            </div>
            <p className="text-sm leading-relaxed text-ink-muted">
              Search across Japanese spellings, kana readings, kanji, and English meanings with
              N5/N4, part-of-speech, topic, and textbook filters.
            </p>
          </div>
          <div>
            <Link to="/vocabulary" className={getButtonClasses('secondary', 'md')}>
              <span>Open vocabulary browser</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </Card>

        <Card className="flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-seal">
              <Layers className="h-5 w-5" aria-hidden="true" />
              <h3 className="text-base font-semibold text-ink">Bidirectional flashcards</h3>
            </div>
            <p className="text-sm leading-relaxed text-ink-muted">
              Practice Japanese → English recognition and English → Japanese recall with due-review
              and new-word study modes.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/study?mode=due" className={getButtonClasses('secondary', 'md')}>
              <span>Due-review session</span>
            </Link>
            <Link to="/study?mode=new" className={getButtonClasses('outline', 'md')}>
              <span>New-word session</span>
            </Link>
          </div>
        </Card>
      </section>

      {!dataset.hasImportedData ? (
        <EmptyState
          icon={Layers}
          title="Vocabulary database is not loaded yet"
          description="Nihongo Path keeps all vocabulary and review progress local to your device. Verified N5 and N4 datasets will populate this dashboard after the IndexedDB data layer and import pipeline phases are completed."
          note={COVERAGE_DISCLAIMER}
          action={
            <Link to="/settings" className={getButtonClasses('outline', 'md')}>
              <span>Review planned data sources &amp; settings</span>
            </Link>
          }
        />
      ) : null}
    </div>
  );
}
