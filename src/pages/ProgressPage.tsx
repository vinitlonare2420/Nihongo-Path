import { useEffect, useState } from 'react';
import { BarChart3, CheckCircle2, Clock, Flame, GraduationCap, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { getButtonClasses } from '@/components/ui/buttonStyles';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { StatCard } from '@/components/ui/StatCard';
import { createEmptyWorkspaceSnapshot, foundationDataPort } from '@/services/foundationDataPort';
import type { StudyWorkspaceSnapshot } from '@/types/foundation';

export function ProgressPage() {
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
  const hasAnyReviews = progress.recentActivity.some((day) => day.reviewCount > 0);
  const maxActivityCount = Math.max(1, ...progress.recentActivity.map((day) => day.reviewCount));

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Learning Analytics"
        title="Progress"
        description="Track learned words, active review backlog, N5/N4 coverage, study streak, and daily review history derived strictly from local IndexedDB records."
        actions={
          <Badge variant="neutral">
            {hasAnyReviews ? 'Active local logs' : 'No review logs yet'}
          </Badge>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Learned words"
          value={progress.learnedCount}
          helperText="Known or mature local cards"
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label="Learning words"
          value={progress.learningCount}
          helperText="Currently in short intervals"
          icon={GraduationCap}
          tone="accent"
        />
        <StatCard
          label="New words"
          value={progress.newCount}
          helperText="Unstarted imported words"
          icon={Sparkles}
        />
        <StatCard
          label="Due reviews"
          value={progress.dueCount}
          helperText="Cards scheduled for recall"
          icon={Clock}
          tone="seal"
        />
        <StatCard
          label="Study streak"
          value={`${progress.streakDays} days`}
          helperText="Consecutive active study days"
          icon={Flame}
          tone="seal"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-ink">N5 &amp; N4 progress</h2>
              <p className="text-xs leading-relaxed text-ink-muted">
                Totals reflect only imported, verified entries in your local database—never preset
                assumptions.
              </p>
            </div>
            <Badge variant="neutral">
              {dataset.hasImportedData ? `${dataset.totalLexemes} total` : '0 imported'}
            </Badge>
          </div>

          <div className="space-y-4">
            <ProgressBar
              label="JLPT N5 curated collection"
              value={progress.n5LearnedCount}
              max={dataset.n5Count}
              showValueText={
                dataset.n5Count > 0
                  ? `${progress.n5LearnedCount} / ${dataset.n5Count}`
                  : '0 / 0 (awaiting import)'
              }
              tone="accent"
            />
            <ProgressBar
              label="JLPT N4 curated collection"
              value={progress.n4LearnedCount}
              max={dataset.n4Count}
              showValueText={
                dataset.n4Count > 0
                  ? `${progress.n4LearnedCount} / ${dataset.n4Count}`
                  : '0 / 0 (awaiting import)'
              }
              tone="seal"
            />
          </div>

          <p className="rounded-xl bg-surface-subtle px-3.5 py-2.5 text-xs leading-relaxed text-ink-muted">
            When review accuracy or retention summaries are added later, they will be explicitly
            labeled as estimates based on local review outcomes.
          </p>
        </Card>

        <Card className="space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-ink">Review activity (7 days)</h2>
              <p className="text-xs leading-relaxed text-ink-muted">
                Completed flashcard reviews per calendar day stored in IndexedDB.
              </p>
            </div>
            <Badge variant="neutral">7d chart</Badge>
          </div>

          {hasAnyReviews ? (
            <div
              className="grid h-44 grid-cols-7 items-end gap-2 rounded-2xl border border-border bg-canvas p-4"
              role="img"
              aria-label="7-day review activity bar chart"
            >
              {progress.recentActivity.map((day) => {
                const heightPct = Math.round((day.reviewCount / maxActivityCount) * 100);
                return (
                  <div
                    key={day.dateIso}
                    className="flex h-full flex-col items-center justify-end gap-2"
                  >
                    <span className="text-[11px] tabular-nums text-ink-muted">
                      {day.reviewCount}
                    </span>
                    <div
                      className="w-full max-w-[32px] rounded-t-lg bg-accent"
                      style={{ height: `${Math.max(6, heightPct)}%` }}
                    />
                    <span className="text-xs font-medium text-ink-muted">{day.label}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              <div
                className="grid h-36 grid-cols-7 items-end gap-2 rounded-2xl border border-dashed border-border bg-surface-subtle/50 p-4"
                aria-hidden="true"
              >
                {progress.recentActivity.map((day) => (
                  <div
                    key={day.dateIso}
                    className="flex h-full flex-col items-center justify-end gap-2"
                  >
                    <div className="h-1.5 w-full max-w-[28px] rounded-full bg-border" />
                    <span className="text-xs font-medium text-ink-muted">{day.label}</span>
                  </div>
                ))}
              </div>
              <p className="text-center text-xs text-ink-muted">
                No review activity recorded yet. Complete study sessions to populate this 7-day
                chart with real counts.
              </p>
            </div>
          )}
        </Card>
      </div>

      {!dataset.hasImportedData && !hasAnyReviews ? (
        <EmptyState
          icon={BarChart3}
          title="No progress statistics recorded yet"
          description="Instead of showing simulated charts or streaks, Nihongo Path waits for real local study events. Once vocabulary is imported and reviewed, learned counts, N5/N4 completion bars, and daily activity will update automatically."
          action={
            <>
              <Link to="/study" className={getButtonClasses('primary', 'md')}>
                <span>Open study session</span>
              </Link>
              <Link to="/" className={getButtonClasses('outline', 'md')}>
                <span>Return to dashboard</span>
              </Link>
            </>
          }
          note="Progress data stays on your device in IndexedDB across browser refreshes."
        />
      ) : (
        <div className="flex flex-wrap gap-3">
          <Link to="/study" className={getButtonClasses('primary', 'md')}>
            <span>Open study session</span>
          </Link>
          <Link to="/" className={getButtonClasses('outline', 'md')}>
            <span>Return to dashboard</span>
          </Link>
        </div>
      )}
    </div>
  );
}
