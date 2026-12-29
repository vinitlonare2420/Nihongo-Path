import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import type { VocabularyBrowserItem } from '@/services/vocabularyBrowserService';
import type { ReviewStatus } from '@/types/vocabulary';

interface VocabularyResultCardProps {
  item: VocabularyBrowserItem;
}

const STATUS_BADGE_VARIANT: Record<ReviewStatus, 'neutral' | 'accent' | 'warning' | 'success'> = {
  new: 'neutral',
  learning: 'warning',
  review: 'accent',
  known: 'success',
  suspended: 'neutral',
};

const STATUS_LABELS: Record<ReviewStatus, string> = {
  new: 'New',
  learning: 'Learning',
  review: 'Review',
  known: 'Known',
  suspended: 'Suspended',
};

export function VocabularyResultCard({ item }: VocabularyResultCardProps) {
  const showReadingSeparately =
    item.primaryReading !== null && item.primaryReading !== item.primaryForm;
  const hasLevelDisagreement =
    item.sourceLevels.length > 1 ||
    (item.sourceLevels.length === 1 &&
      item.recommendedLevel !== null &&
      item.sourceLevels[0] !== item.recommendedLevel);

  return (
    <article className="rounded-2xl border border-border bg-surface shadow-paper transition-colors duration-150 hover:border-accent/40">
      <Link
        to={`/vocabulary/${encodeURIComponent(item.lexemeId)}`}
        className="flex flex-col gap-3 rounded-2xl p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:flex-row sm:items-center sm:justify-between sm:p-5"
      >
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="font-jp text-xl font-semibold tracking-tight text-ink sm:text-2xl">
              {item.primaryForm}
            </h2>
            {showReadingSeparately ? (
              <span className="font-jp text-sm text-ink-muted">{item.primaryReading}</span>
            ) : null}
          </div>

          <p className="text-sm leading-relaxed text-ink">{item.glosses.join('; ')}</p>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
            {item.partOfSpeech.length > 0 ? <span>{item.partOfSpeech.join(', ')}</span> : null}
            {item.alternateForms.length > 0 ? (
              <span className="font-jp">Alt: {item.alternateForms.join(' · ')}</span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:max-w-[280px] sm:justify-end">
          {item.recommendedLevel ? (
            <Badge variant={item.recommendedLevel === 'N5' ? 'n5' : 'n4'}>
              {item.recommendedLevel}
            </Badge>
          ) : null}

          {hasLevelDisagreement ? (
            <Badge variant="warning">Sources: {item.sourceLevels.join('/')}</Badge>
          ) : null}

          <Badge variant={STATUS_BADGE_VARIANT[item.learningStatus]}>
            {STATUS_LABELS[item.learningStatus]}
          </Badge>

          {item.lexemeStatus === 'needs_review' ? (
            <Badge variant="warning">Needs review</Badge>
          ) : null}

          {item.verifiedTextbooks.map((mapping) => (
            <Badge
              key={`${mapping.textbook}-${mapping.edition}-${mapping.volume}-${mapping.lesson}`}
              variant="neutral"
            >
              {mapping.textbook} · {mapping.lesson}
            </Badge>
          ))}

          <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
        </div>
      </Link>
    </article>
  );
}
