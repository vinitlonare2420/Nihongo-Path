import { useMemo, useState } from 'react';
import { BookOpen, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { getButtonClasses } from '@/components/ui/buttonStyles';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import {
  COVERAGE_DISCLAIMER,
  INITIAL_VOCABULARY_FILTERS,
  LEARNING_STATUS_OPTIONS,
  PART_OF_SPEECH_OPTIONS,
  TEXTBOOK_OPTIONS,
  TOPIC_OPTIONS,
  VOCABULARY_LEVEL_OPTIONS,
} from '@/constants/studyOptions';
import type {
  LearningStatusFilter,
  PartOfSpeechFilter,
  TextbookFilter,
  TopicFilter,
  VocabularyFilterState,
} from '@/types/foundation';

export function VocabularyPage() {
  const [filters, setFilters] = useState<VocabularyFilterState>(INITIAL_VOCABULARY_FILTERS);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.query.trim().length > 0) count += 1;
    if (filters.level !== 'ALL') count += 1;
    if (filters.partOfSpeech !== 'all') count += 1;
    if (filters.topic !== 'all') count += 1;
    if (filters.textbook !== 'all') count += 1;
    if (filters.status !== 'all') count += 1;
    return count;
  }, [filters]);

  const handleReset = () => {
    setFilters(INITIAL_VOCABULARY_FILTERS);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Curated Collection"
        title="Vocabulary browser"
        description="Filter N5 and N4 vocabulary by spelling, reading, part of speech, topic, verified textbook mapping, and study status."
        actions={<Badge variant="neutral">0 imported words</Badge>}
      />

      <div
        role="note"
        className="rounded-2xl border border-accent/25 bg-accent/5 px-4 py-3 text-xs leading-relaxed text-ink-muted sm:text-sm"
      >
        <span className="font-semibold text-ink">Coverage note: </span>
        {COVERAGE_DISCLAIMER}
      </div>

      <Card className="space-y-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              JLPT Level
            </span>
            <SegmentedControl
              label="Filter vocabulary by JLPT level"
              value={filters.level}
              options={VOCABULARY_LEVEL_OPTIONS}
              onChange={(level) => setFilters((prev) => ({ ...prev, level }))}
            />
          </div>

          <div className="w-full md:max-w-md">
            <label
              htmlFor="vocab-search"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted"
            >
              Search Japanese, reading, kanji, or English
            </label>
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-3.5 h-4 w-4 text-ink-muted"
                aria-hidden="true"
              />
              <input
                id="vocab-search"
                type="search"
                value={filters.query}
                onChange={(event) => setFilters((prev) => ({ ...prev, query: event.target.value }))}
                placeholder="Search Japanese, hiragana, kanji, or English..."
                className="min-h-[44px] w-full rounded-xl border border-border bg-canvas pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              />
            </div>
          </div>
        </div>

        <div className="border-t border-border pt-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Detailed filters</span>
              {activeFilterCount > 0 ? (
                <Badge variant="accent">{activeFilterCount} active</Badge>
              ) : null}
            </div>
            {activeFilterCount > 0 ? (
              <Button variant="ghost" size="sm" onClick={handleReset}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset filters</span>
              </Button>
            ) : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <label htmlFor="filter-pos" className="block text-xs font-medium text-ink-muted">
                Part of speech
              </label>
              <select
                id="filter-pos"
                value={filters.partOfSpeech}
                onChange={(event) =>
                  setFilters((prev) => ({
                    ...prev,
                    partOfSpeech: event.target.value as PartOfSpeechFilter,
                  }))
                }
                className="min-h-[44px] w-full rounded-xl border border-border bg-canvas px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {PART_OF_SPEECH_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="filter-topic" className="block text-xs font-medium text-ink-muted">
                Topic
              </label>
              <select
                id="filter-topic"
                value={filters.topic}
                onChange={(event) =>
                  setFilters((prev) => ({
                    ...prev,
                    topic: event.target.value as TopicFilter,
                  }))
                }
                className="min-h-[44px] w-full rounded-xl border border-border bg-canvas px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {TOPIC_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="filter-textbook" className="block text-xs font-medium text-ink-muted">
                Textbook
              </label>
              <select
                id="filter-textbook"
                value={filters.textbook}
                onChange={(event) =>
                  setFilters((prev) => ({
                    ...prev,
                    textbook: event.target.value as TextbookFilter,
                  }))
                }
                className="min-h-[44px] w-full rounded-xl border border-border bg-canvas px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {TEXTBOOK_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="filter-status" className="block text-xs font-medium text-ink-muted">
                Learning status
              </label>
              <select
                id="filter-status"
                value={filters.status}
                onChange={(event) =>
                  setFilters((prev) => ({
                    ...prev,
                    status: event.target.value as LearningStatusFilter,
                  }))
                }
                className="min-h-[44px] w-full rounded-xl border border-border bg-canvas px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {LEARNING_STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </Card>

      <EmptyState
        icon={BookOpen}
        title="No vocabulary records imported yet"
        description={
          activeFilterCount > 0
            ? 'No vocabulary entries exist in local storage yet for the selected filters. Once verified N5 and N4 datasets are imported, matching words will appear here with written form, kana reading, English gloss, and source provenance.'
            : 'No verified vocabulary dataset is stored in IndexedDB yet. This browser is wired for indexed Japanese, reading, kanji, and English queries without inventing sample production vocabulary.'
        }
        note="Genki and Minna no Nihongo filters will surface entries only when verified, legally sourced textbook mappings are imported."
        action={
          <>
            {activeFilterCount > 0 ? (
              <Button variant="secondary" onClick={handleReset}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Clear filters</span>
              </Button>
            ) : null}
            <Link to="/settings" className={getButtonClasses('outline', 'md')}>
              <span>View source &amp; license policy</span>
            </Link>
          </>
        }
      />
    </div>
  );
}
