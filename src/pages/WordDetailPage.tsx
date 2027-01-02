import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookMarked,
  CheckCircle2,
  ExternalLink,
  Layers,
  Quote,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { getButtonClasses } from '@/components/ui/buttonStyles';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { getSharedDatabase, type NihongoPathDatabase } from '@/db/nihongoDb';
import {
  addLexemeToStudy,
  loadWordDetail,
  markLexemeKnown,
  type WordDetailLoadResult,
} from '@/services/wordDetailService';
import type { ReviewStatus } from '@/types/vocabulary';

interface WordDetailPageProps {
  database?: NihongoPathDatabase;
  initialIncludeUnverified?: boolean;
  showDevToggle?: boolean;
}

const REVIEW_STATUS_BADGE: Record<
  ReviewStatus,
  { label: string; variant: 'neutral' | 'accent' | 'warning' | 'success' }
> = {
  new: { label: 'New', variant: 'neutral' },
  learning: { label: 'In study (Learning)', variant: 'warning' },
  review: { label: 'In study (Review)', variant: 'accent' },
  known: { label: 'Known', variant: 'success' },
  suspended: { label: 'Suspended', variant: 'neutral' },
};

export function WordDetailPage({
  database,
  initialIncludeUnverified = false,
  showDevToggle = import.meta.env.DEV,
}: WordDetailPageProps) {
  const { lexemeId = '' } = useParams<{ lexemeId: string }>();
  const db = useMemo(() => database ?? getSharedDatabase(), [database]);
  const [includeUnverified, setIncludeUnverified] = useState(initialIncludeUnverified);
  const [isLoading, setIsLoading] = useState(true);
  const [loadResult, setLoadResult] = useState<WordDetailLoadResult>({ kind: 'not_found' });
  const [actionPending, setActionPending] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string>('');

  const refreshDetail = useCallback(async () => {
    setIsLoading(true);
    const next = await loadWordDetail(db, lexemeId, { includeUnverified });
    setLoadResult(next);
    setIsLoading(false);
  }, [db, lexemeId, includeUnverified]);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setActionFeedback('');

    void loadWordDetail(db, lexemeId, { includeUnverified }).then((next) => {
      if (active) {
        setLoadResult(next);
        setIsLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, [db, lexemeId, includeUnverified]);

  const handleAddToStudy = async () => {
    if (loadResult.kind !== 'ready') return;
    setActionPending(true);
    try {
      await addLexemeToStudy(db, loadResult.detail.lexeme.id);
      await refreshDetail();
      setActionFeedback('Added word to your active study queue.');
    } finally {
      setActionPending(false);
    }
  };

  const handleMarkKnown = async () => {
    if (loadResult.kind !== 'ready') return;
    setActionPending(true);
    try {
      await markLexemeKnown(db, loadResult.detail.lexeme.id);
      await refreshDetail();
      setActionFeedback('Marked word as known.');
    } finally {
      setActionPending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/vocabulary" className={getButtonClasses('ghost', 'sm')}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to vocabulary</span>
        </Link>

        {showDevToggle ? (
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium text-ink-muted">
            <input
              type="checkbox"
              checked={includeUnverified}
              onChange={(event) => setIncludeUnverified(event.target.checked)}
              className="h-4 w-4 accent-[rgb(var(--color-accent))]"
            />
            <span>Development / Admin: include unverified data</span>
          </label>
        ) : null}
      </div>

      {isLoading ? (
        <div role="status" aria-live="polite" className="space-y-4">
          <p className="text-xs font-medium text-ink-muted">Loading word details...</p>
          <div className="h-44 animate-pulse rounded-2xl border border-border bg-surface/80 motion-reduce:animate-none" />
          <div className="h-32 animate-pulse rounded-2xl border border-border bg-surface/80 motion-reduce:animate-none" />
        </div>
      ) : loadResult.kind === 'not_found' ? (
        <EmptyState
          icon={Sparkles}
          title="Vocabulary entry not found"
          headingLevel="h1"
          description="No record with that identifier exists in your local IndexedDB catalog."
          action={
            <Link to="/vocabulary" className={getButtonClasses('primary', 'md')}>
              <span>Return to vocabulary browser</span>
            </Link>
          }
        />
      ) : loadResult.kind === 'unconfirmed' ? (
        <EmptyState
          icon={AlertTriangle}
          title="Entry is awaiting verification"
          headingLevel="h1"
          description={`Record "${loadResult.lexemeId}" currently has status "${loadResult.lexemeStatus}" and is hidden from confirmed learner views until provenance and meanings are reviewed.`}
          action={
            <Link to="/vocabulary" className={getButtonClasses('outline', 'md')}>
              <span>Return to vocabulary browser</span>
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          {loadResult.detail.hasUnverifiedContent ? (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-4 text-sm text-ink"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-semibold">
                  Development / Admin inspection: includes unverified content
                </p>
                <p className="text-xs leading-relaxed text-ink-muted">
                  This record or some of its fields are marked unverified/needs review and must not
                  be treated as confirmed learner vocabulary.
                </p>
              </div>
            </div>
          ) : null}

          <Card className="washi-grid space-y-5">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  {loadResult.detail.lexeme.recommendedLevel ? (
                    <Badge
                      variant={loadResult.detail.lexeme.recommendedLevel === 'N5' ? 'n5' : 'n4'}
                    >
                      Recommended: {loadResult.detail.lexeme.recommendedLevel}
                    </Badge>
                  ) : null}
                  <Badge variant={REVIEW_STATUS_BADGE[loadResult.detail.reviewStatus].variant}>
                    {REVIEW_STATUS_BADGE[loadResult.detail.reviewStatus].label}
                  </Badge>
                  {loadResult.detail.lexeme.status !== 'verified' ? (
                    <Badge variant="warning">Unverified ({loadResult.detail.lexeme.status})</Badge>
                  ) : null}
                </div>

                <div className="space-y-1">
                  <h1 className="font-jp text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                    {loadResult.detail.primaryForm.text}
                  </h1>
                  {loadResult.detail.readings.length > 0 ? (
                    <p className="font-jp text-lg text-ink-muted sm:text-xl">
                      {loadResult.detail.readings.map((reading) => reading.text).join(' · ')}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row lg:flex-col">
                <Button
                  variant="primary"
                  size="md"
                  disabled={
                    actionPending ||
                    loadResult.detail.lexeme.status === 'unverified' ||
                    loadResult.detail.lexeme.status === 'rejected' ||
                    loadResult.detail.reviewStatus === 'learning' ||
                    loadResult.detail.reviewStatus === 'review'
                  }
                  onClick={() => void handleAddToStudy()}
                >
                  <Layers className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {loadResult.detail.reviewStatus === 'learning' ||
                    loadResult.detail.reviewStatus === 'review'
                      ? 'Already in study'
                      : 'Add to study'}
                  </span>
                </Button>

                <Button
                  variant="outline"
                  size="md"
                  disabled={
                    actionPending ||
                    loadResult.detail.lexeme.status === 'unverified' ||
                    loadResult.detail.lexeme.status === 'rejected' ||
                    loadResult.detail.reviewStatus === 'known'
                  }
                  onClick={() => void handleMarkKnown()}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {loadResult.detail.reviewStatus === 'known' ? 'Marked known' : 'Mark known'}
                  </span>
                </Button>
              </div>
            </div>

            {actionFeedback ? (
              <p role="status" aria-live="polite" className="text-xs font-medium text-success">
                {actionFeedback}
              </p>
            ) : null}
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="space-y-4">
              <h2 className="text-lg font-semibold text-ink">Written forms &amp; readings</h2>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Forms
                </h3>
                <ul className="space-y-2">
                  {[loadResult.detail.primaryForm, ...loadResult.detail.alternateForms].map(
                    (form) => (
                      <li
                        key={form.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-canvas px-3.5 py-2.5"
                      >
                        <span className="font-jp text-lg font-medium text-ink">{form.text}</span>
                        <div className="flex items-center gap-1.5">
                          {form.isPrimary ? <Badge variant="accent">Primary</Badge> : null}
                          <Badge variant="neutral">{form.script}</Badge>
                        </div>
                      </li>
                    ),
                  )}
                </ul>
              </div>

              {loadResult.detail.readings.length > 0 ? (
                <div className="space-y-2 border-t border-border pt-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Readings
                  </h3>
                  <ul className="space-y-2">
                    {loadResult.detail.readings.map((reading) => (
                      <li
                        key={reading.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-canvas px-3.5 py-2.5"
                      >
                        <span className="font-jp text-base font-medium text-ink">
                          {reading.text}
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="neutral">{reading.readingType}</Badge>
                          {reading.sourceIds.map((sourceId) => (
                            <Badge key={sourceId} variant="neutral">
                              {loadResult.detail.sourceNameById[sourceId] ?? sourceId}
                            </Badge>
                          ))}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </Card>

            <Card className="space-y-4">
              <h2 className="text-lg font-semibold text-ink">Meanings &amp; usage</h2>
              <ol className="space-y-3">
                {loadResult.detail.senses.map((sense, index) => (
                  <li
                    key={sense.id}
                    className="space-y-2 rounded-xl border border-border bg-canvas p-3.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="text-sm font-medium text-ink sm:text-base">
                        <span className="mr-2 font-semibold text-accent tabular-nums">
                          {index + 1}.
                        </span>
                        {sense.glosses.join('; ')}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {sense.partOfSpeech.map((pos) => (
                          <Badge key={pos} variant="neutral">
                            {pos}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {sense.usageNote ? (
                      <p className="rounded-lg bg-surface-subtle px-3 py-2 text-xs leading-relaxed text-ink-muted">
                        <span className="font-semibold text-ink">Usage note: </span>
                        {sense.usageNote}
                      </p>
                    ) : null}

                    <div className="flex flex-wrap gap-1.5">
                      {sense.sourceIds.map((sourceId) => (
                        <Badge key={sourceId} variant="neutral">
                          Source: {loadResult.detail.sourceNameById[sourceId] ?? sourceId}
                        </Badge>
                      ))}
                    </div>
                  </li>
                ))}
              </ol>
            </Card>
          </div>

          {loadResult.detail.levelAssignments.length > 0 ? (
            <Card className="space-y-4">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-ink">Source-specific JLPT levels</h2>
                <p className="text-xs text-ink-muted">
                  Assignments are preserved per reference list without flattening disagreements.
                </p>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2">
                {loadResult.detail.levelAssignments.map((assignment) => (
                  <li
                    key={assignment.id}
                    className="space-y-1.5 rounded-xl border border-border bg-canvas p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant={assignment.level === 'N5' ? 'n5' : 'n4'}>
                        {assignment.level}
                      </Badge>
                      <Badge variant="neutral">Confidence: {assignment.confidence}</Badge>
                    </div>
                    <p className="text-xs font-medium text-ink">
                      {loadResult.detail.sourceNameById[assignment.sourceId] ?? assignment.sourceId}
                    </p>
                    {assignment.notes ? (
                      <p className="text-xs text-ink-muted">{assignment.notes}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          {loadResult.detail.verifiedTextbookMappings.length > 0 ||
          loadResult.detail.unverifiedTextbookMappings.length > 0 ? (
            <Card className="space-y-4">
              <div className="flex items-center gap-2 text-accent">
                <BookMarked className="h-5 w-5" aria-hidden="true" />
                <h2 className="text-lg font-semibold text-ink">Textbook references</h2>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2">
                {loadResult.detail.verifiedTextbookMappings.map((mapping) => (
                  <li
                    key={mapping.id}
                    className="space-y-1.5 rounded-xl border border-border bg-canvas p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink">{mapping.textbook}</span>
                      <Badge variant="success">Verified</Badge>
                    </div>
                    <p className="text-xs text-ink-muted">
                      Edition: {mapping.edition} · Vol. {mapping.volume} · Lesson {mapping.lesson}
                      {mapping.section ? ` · ${mapping.section}` : ''}
                    </p>
                    <p className="text-[11px] text-ink-muted">
                      Verified via:{' '}
                      {loadResult.detail.sourceNameById[mapping.verificationSourceId] ??
                        mapping.verificationSourceId}
                    </p>
                  </li>
                ))}
                {loadResult.detail.unverifiedTextbookMappings.map((mapping) => (
                  <li
                    key={mapping.id}
                    className="space-y-1.5 rounded-xl border border-warning/40 bg-warning/5 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink">{mapping.textbook}</span>
                      <Badge variant="warning">Unverified (needs_review)</Badge>
                    </div>
                    <p className="text-xs text-ink-muted">
                      Edition: {mapping.edition} · Vol. {mapping.volume} · Lesson {mapping.lesson}
                      {mapping.section ? ` · ${mapping.section}` : ''}
                    </p>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          {loadResult.detail.examples.length > 0 ? (
            <Card className="space-y-4">
              <div className="flex items-center gap-2 text-seal">
                <Quote className="h-5 w-5" aria-hidden="true" />
                <h2 className="text-lg font-semibold text-ink">Example sentences</h2>
              </div>
              <ul className="space-y-3">
                {loadResult.detail.examples.map((example) => (
                  <li
                    key={example.id}
                    className="space-y-1.5 rounded-xl border border-border bg-canvas p-4"
                  >
                    <p className="font-jp text-base font-medium text-ink sm:text-lg">
                      {example.japanese}
                    </p>
                    {example.reading ? (
                      <p className="font-jp text-xs text-ink-muted">{example.reading}</p>
                    ) : null}
                    <p className="text-sm text-ink">{example.english}</p>
                    <p className="pt-1 text-[11px] text-ink-muted">
                      License: {example.license} · Attribution: {example.attribution}
                      {example.author ? ` · Author: ${example.author}` : ''}
                    </p>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          {loadResult.detail.sources.length > 0 ? (
            <Card className="space-y-4">
              <div className="flex items-center gap-2 text-accent">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                <h2 className="text-lg font-semibold text-ink">
                  Sources &amp; license attribution
                </h2>
              </div>
              <ul className="grid gap-3 md:grid-cols-2">
                {loadResult.detail.sources.map((source) => (
                  <li
                    key={source.id}
                    className="space-y-1.5 rounded-xl border border-border bg-canvas p-4 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-ink">{source.name}</h3>
                      {source.safeHref ? (
                        <a
                          href={source.safeHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        >
                          <span>Source</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>
                    <p className="text-ink-muted">
                      License: <span className="font-medium text-ink">{source.license}</span> ·
                      Version/Date: {source.versionOrAccessDate}
                    </p>
                    <p className="text-ink-muted">{source.attributionText}</p>
                    {source.transformationNotes ? (
                      <p className="text-ink-muted">Notes: {source.transformationNotes}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>
      )}
    </div>
  );
}
