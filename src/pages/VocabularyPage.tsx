import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { getButtonClasses } from '@/components/ui/buttonStyles';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { VocabularyResultCard } from '@/components/vocabulary/VocabularyResultCard';
import {
  COVERAGE_DISCLAIMER,
  INITIAL_VOCABULARY_FILTERS,
  LEARNING_STATUS_OPTIONS,
  PART_OF_SPEECH_OPTIONS,
  TEXTBOOK_OPTIONS,
  TOPIC_OPTIONS,
  VOCABULARY_LEVEL_OPTIONS,
} from '@/constants/studyOptions';
import { getSharedDatabase, type NihongoPathDatabase } from '@/db/nihongoDb';
import {
  queryVocabularyBrowser,
  type VocabularyBrowserQueryResult,
} from '@/services/vocabularyBrowserService';
import type {
  LearningStatusFilter,
  PartOfSpeechFilter,
  TextbookFilter,
  TopicFilter,
  VocabularyFilterState,
} from '@/types/foundation';

interface VocabularyPageProps {
  database?: NihongoPathDatabase;
  pageSize?: number;
}

const DEFAULT_PAGE_SIZE = 24;

export function VocabularyPage({ database, pageSize = DEFAULT_PAGE_SIZE }: VocabularyPageProps) {
  const db = useMemo(() => database ?? getSharedDatabase(), [database]);
  const [filters, setFilters] = useState<VocabularyFilterState>(INITIAL_VOCABULARY_FILTERS);
  const [page, setPage] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<VocabularyBrowserQueryResult>({
    datasetHasEntries: false,
    totalCatalogLexemes: 0,
    totalMatched: 0,
    page: 1,
    pageSize,
    totalPages: 1,
    items: [],
  });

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

  const updateFilters = useCallback(
    (updater: (prev: VocabularyFilterState) => VocabularyFilterState) => {
      setFilters(updater);
      setPage(1);
    },
    [],
  );

  const handleReset = useCallback(() => {
    setFilters(INITIAL_VOCABULARY_FILTERS);
    setPage(1);
  }, []);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setErrorMessage(null);

    void queryVocabularyBrowser(db, filters, { page, pageSize })
      .then((nextResult) => {
        if (active) {
          setResult(nextResult);
          setHasLoadedOnce(true);
          setIsLoading(false);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : 'Unable to read local vocabulary storage.',
          );
          setHasLoadedOnce(true);
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [db, filters, page, pageSize, reloadToken]);

  const rangeStart = result.totalMatched === 0 ? 0 : (result.page - 1) * result.pageSize + 1;
  const rangeEnd = Math.min(result.totalMatched, result.page * result.pageSize);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Curated Collection"
        title="Vocabulary browser"
        description="Filter N5 and N4 vocabulary by spelling, reading, part of speech, topic, verified textbook mapping, and study status."
        actions={
          <Badge variant="neutral" className="tabular-nums">
            {result.datasetHasEntries
              ? `${result.totalMatched} matching`
              : `${result.totalCatalogLexemes} imported words`}
          </Badge>
        }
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
              onChange={(level) => updateFilters((prev) => ({ ...prev, level }))}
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
                onChange={(event) =>
                  updateFilters((prev) => ({ ...prev, query: event.target.value }))
                }
                placeholder="Search Japanese, hiragana, kanji, or English..."
                className="min-h-[44px] w-full rounded-xl border border-border bg-canvas pl-10 pr-10 text-sm text-ink placeholder:text-ink-muted/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent [&::-webkit-search-cancel-button]:hidden"
              />
              {filters.query.length > 0 ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => updateFilters((prev) => ({ ...prev, query: '' }))}
                  className="absolute right-1.5 flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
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
                  updateFilters((prev) => ({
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
                  updateFilters((prev) => ({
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
                  updateFilters((prev) => ({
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
                  updateFilters((prev) => ({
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

      {isLoading && !hasLoadedOnce ? (
        <div role="status" aria-live="polite" className="space-y-3">
          <p className="text-xs font-medium text-ink-muted">Loading local vocabulary index...</p>
          {[0, 1, 2].map((skeleton) => (
            <div
              key={skeleton}
              aria-hidden="true"
              className="h-24 animate-pulse rounded-2xl border border-border bg-surface/80 p-5 motion-reduce:animate-none"
            />
          ))}
        </div>
      ) : errorMessage ? (
        <EmptyState
          icon={AlertCircle}
          title="Unable to query local vocabulary database"
          description={errorMessage}
          action={
            <Button variant="secondary" onClick={() => setReloadToken((value) => value + 1)}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Retry query</span>
            </Button>
          }
        />
      ) : !result.datasetHasEntries ? (
        <EmptyState
          icon={BookOpen}
          title="No vocabulary records imported yet"
          description="No verified vocabulary dataset is stored in IndexedDB yet. Once verified N5 and N4 datasets are imported through the Phase 3 data pipeline, you can browse and search by Japanese spelling, kana reading, kanji, and English meaning here."
          note="Genki and Minna no Nihongo filters surface entries only when verified, legally sourced textbook mappings are imported."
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
      ) : result.items.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No vocabulary matches your current filters"
          description="Try broadening your search query, switching the JLPT level selector to All, or clearing active part-of-speech, topic, textbook, or status filters."
          action={
            <Button variant="secondary" onClick={handleReset}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset all filters</span>
            </Button>
          }
        />
      ) : (
        <section
          aria-label="Vocabulary results"
          aria-busy={isLoading}
          className={`space-y-4 transition-opacity duration-150 ${isLoading ? 'opacity-60' : 'opacity-100'}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
            <p className="tabular-nums">
              Showing <span className="font-semibold text-ink">{rangeStart}</span>–
              <span className="font-semibold text-ink">{rangeEnd}</span> of{' '}
              <span className="font-semibold text-ink">{result.totalMatched}</span> verified entries
              {isLoading ? <span className="ml-2 text-accent">Updating...</span> : null}
            </p>
            {result.totalPages > 1 ? (
              <p className="tabular-nums">
                Page {result.page} of {result.totalPages}
              </p>
            ) : null}
          </div>

          <ul aria-label="Vocabulary list" className="space-y-3">
            {result.items.map((item) => (
              <li key={item.lexemeId}>
                <VocabularyResultCard item={item} />
              </li>
            ))}
          </ul>

          {result.totalPages > 1 ? (
            <nav
              aria-label="Vocabulary pagination"
              className="flex items-center justify-between gap-3 border-t border-border pt-4"
            >
              <Button
                variant="outline"
                size="sm"
                disabled={result.page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Previous</span>
              </Button>
              <span className="text-xs font-medium text-ink-muted tabular-nums">
                Page {result.page} of {result.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={result.page >= result.totalPages}
                onClick={() => setPage((current) => Math.min(result.totalPages, current + 1))}
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </nav>
          ) : null}
        </section>
      )}
    </div>
  );
}
