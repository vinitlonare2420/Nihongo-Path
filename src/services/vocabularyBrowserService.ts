import { getSharedDatabase, type NihongoPathDatabase } from '@/db/nihongoDb';
import {
  normalizeEnglishGlossForComparison,
  normalizeJapaneseForComparison,
  normalizeToNfc,
} from '@/services/import/unicode';
import type { JlptLevel, PartOfSpeechFilter, VocabularyFilterState } from '@/types/foundation';
import type {
  Form,
  LevelAssignment,
  Lexeme,
  LexemeStatus,
  Reading,
  ReviewState,
  ReviewStatus,
  Sense,
  TextbookMapping,
  TextbookTitle,
} from '@/types/vocabulary';

export interface VerifiedTextbookSummary {
  textbook: TextbookTitle;
  edition: string;
  volume: string;
  lesson: string;
}

export interface VocabularyBrowserItem {
  lexemeId: string;
  primaryForm: string;
  alternateForms: string[];
  primaryReading: string | null;
  allReadings: string[];
  glosses: string[];
  partOfSpeech: string[];
  recommendedLevel: JlptLevel | null;
  sourceLevels: JlptLevel[];
  topicIds: string[];
  verifiedTextbooks: VerifiedTextbookSummary[];
  learningStatus: ReviewStatus;
  lexemeStatus: LexemeStatus;
}

export interface VocabularyBrowserQueryOptions {
  page?: number;
  pageSize?: number;
  includeNeedsReview?: boolean;
}

export interface VocabularyBrowserQueryResult {
  datasetHasEntries: boolean;
  totalCatalogLexemes: number;
  totalMatched: number;
  page: number;
  pageSize: number;
  totalPages: number;
  items: VocabularyBrowserItem[];
}

const DEFAULT_PAGE_SIZE = 24;

const POS_ALIASES: Record<Exclude<PartOfSpeechFilter, 'all'>, readonly string[]> = {
  noun: ['noun', 'n', 'n-adv', 'n-t', 'n-pref', 'n-suf'],
  verb: ['verb', 'v1', 'v5', 'v5u', 'v5k', 'v5s', 'v5t', 'v5n', 'v5m', 'v5r', 'vk', 'vs'],
  'i-adjective': ['i-adjective', 'adj-i', 'adj-ix'],
  'na-adjective': ['na-adjective', 'adj-na', 'adj-no'],
  adverb: ['adverb', 'adv', 'adv-to'],
  particle: ['particle', 'prt'],
  expression: ['expression', 'exp', 'int', 'conj'],
};

function matchesPartOfSpeechFilter(
  entryPosList: ReadonlyArray<string>,
  filter: PartOfSpeechFilter,
): boolean {
  if (filter === 'all') {
    return true;
  }
  const aliases = POS_ALIASES[filter];
  return entryPosList.some((rawPos) => {
    const normalized = rawPos.trim().toLowerCase();
    const tokens = normalized.split(/[\s,/()]+/).filter((token) => token.length > 0);
    return aliases.some(
      (alias) =>
        normalized === alias ||
        tokens.includes(alias) ||
        tokens.some((token) => token.startsWith(`${alias}-`)),
    );
  });
}

function intersectIdSets(current: Set<string> | null, next: Iterable<string>): Set<string> {
  const nextSet = new Set(next);
  if (current === null) {
    return nextSet;
  }
  const intersected = new Set<string>();
  for (const id of current) {
    if (nextSet.has(id)) {
      intersected.add(id);
    }
  }
  return intersected;
}

function computeQueryMatchRank(
  item: VocabularyBrowserItem,
  jpQuery: string,
  enQuery: string,
): number | null {
  const formsNormalized = [item.primaryForm, ...item.alternateForms].map(
    normalizeJapaneseForComparison,
  );
  const readingsNormalized = item.allReadings.map(normalizeJapaneseForComparison);
  const glossesNormalized = item.glosses.map(normalizeEnglishGlossForComparison);

  const primaryFormKey = formsNormalized[0] ?? '';
  const primaryReadingKey = readingsNormalized[0] ?? '';

  if (primaryFormKey === jpQuery || primaryReadingKey === jpQuery) {
    return 0;
  }
  if (
    formsNormalized.some((f) => f.startsWith(jpQuery)) ||
    readingsNormalized.some((r) => r.startsWith(jpQuery))
  ) {
    return 1;
  }
  if (
    formsNormalized.some((f) => f.includes(jpQuery)) ||
    readingsNormalized.some((r) => r.includes(jpQuery))
  ) {
    return 2;
  }
  if (glossesNormalized.some((g) => g === enQuery || g.startsWith(enQuery))) {
    return 3;
  }
  if (glossesNormalized.some((g) => g.includes(enQuery))) {
    return 4;
  }
  return null;
}

/**
 * Queries the local IndexedDB catalog using Dexie indexes before hydrating matching pages.
 * Unverified and rejected lexemes are excluded from public learner browsing.
 */
export async function queryVocabularyBrowser(
  db: NihongoPathDatabase = getSharedDatabase(),
  filters: VocabularyFilterState,
  options: VocabularyBrowserQueryOptions = {},
): Promise<VocabularyBrowserQueryResult> {
  const rawPageSize = options.pageSize ?? DEFAULT_PAGE_SIZE;
  const pageSize =
    Number.isFinite(rawPageSize) && rawPageSize >= 1 ? Math.floor(rawPageSize) : DEFAULT_PAGE_SIZE;
  const rawPage = options.page ?? 1;
  const requestedPage = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  if (typeof indexedDB === 'undefined') {
    return {
      datasetHasEntries: false,
      totalCatalogLexemes: 0,
      totalMatched: 0,
      page: 1,
      pageSize,
      totalPages: 1,
      items: [],
    };
  }

  const totalCatalogLexemes = await db.lexemes.count();
  if (totalCatalogLexemes === 0) {
    return {
      datasetHasEntries: false,
      totalCatalogLexemes: 0,
      totalMatched: 0,
      page: 1,
      pageSize,
      totalPages: 1,
      items: [],
    };
  }

  const allowedLexemeStatuses: LexemeStatus[] = options.includeNeedsReview
    ? ['verified', 'needs_review']
    : ['verified'];

  const visibleLexemes: Lexeme[] = await db.lexemes
    .where('status')
    .anyOf(allowedLexemeStatuses)
    .toArray();

  if (visibleLexemes.length === 0) {
    return {
      datasetHasEntries: false,
      totalCatalogLexemes,
      totalMatched: 0,
      page: 1,
      pageSize,
      totalPages: 1,
      items: [],
    };
  }

  const lexemeById = new Map<string, Lexeme>();
  let candidateIds = new Set<string>();
  for (const lexeme of visibleLexemes) {
    lexemeById.set(lexeme.id, lexeme);
    candidateIds.add(lexeme.id);
  }

  // 1. Indexed JLPT level filter (recommendedLevel OR source-specific levelAssignments)
  if (filters.level !== 'ALL') {
    const [recIds, assignedRows] = await Promise.all([
      db.lexemes.where('recommendedLevel').equals(filters.level).primaryKeys(),
      db.levelAssignments.where('level').equals(filters.level).toArray(),
    ]);
    const levelIds = new Set<string>(recIds);
    for (const row of assignedRows) {
      levelIds.add(row.lexemeId);
    }
    candidateIds = intersectIdSets(candidateIds, levelIds);
  }

  // 2. Multi-entry indexed topic filter
  if (filters.topic !== 'all' && candidateIds.size > 0) {
    const topicIds = await db.lexemes.where('topicIds').equals(filters.topic).primaryKeys();
    candidateIds = intersectIdSets(candidateIds, topicIds);
  }

  // 3. Indexed textbook filter (verified mappings only)
  if (filters.textbook !== 'all' && candidateIds.size > 0) {
    const mappingRows = await db.textbookMappings
      .where('textbook')
      .equals(filters.textbook)
      .toArray();
    const verifiedIds = mappingRows
      .filter((row) => row.status === 'verified')
      .map((row) => row.lexemeId);
    candidateIds = intersectIdSets(candidateIds, verifiedIds);
  }

  // 4. Indexed learning status filter
  if (filters.status !== 'all' && candidateIds.size > 0) {
    if (filters.status === 'new') {
      const nonNewStates = await db.reviewStates
        .where('status')
        .anyOf(['learning', 'review', 'known', 'suspended'])
        .primaryKeys();
      const excluded = new Set(nonNewStates);
      candidateIds = new Set(Array.from(candidateIds).filter((id) => !excluded.has(id)));
    } else {
      const matchingIds = await db.reviewStates
        .where('status')
        .equals(filters.status)
        .primaryKeys();
      candidateIds = intersectIdSets(candidateIds, matchingIds);
    }
  }

  if (candidateIds.size === 0) {
    return {
      datasetHasEntries: true,
      totalCatalogLexemes,
      totalMatched: 0,
      page: 1,
      pageSize,
      totalPages: 1,
      items: [],
    };
  }

  // 5. Optional indexed pre-filter when query starts with Japanese characters?
  // Hydrate candidate lexemes cleanly in bulk via indexed lexemeId lookups so kanji substrings
  // and English gloss searches always match accurately without missing middle-kanji terms.
  const candidateIdList = Array.from(candidateIds);
  const [forms, readings, senses, assignments, textbookMappings, reviewStates] = await Promise.all([
    db.forms.where('lexemeId').anyOf(candidateIdList).toArray(),
    db.readings.where('lexemeId').anyOf(candidateIdList).toArray(),
    db.senses.where('lexemeId').anyOf(candidateIdList).toArray(),
    db.levelAssignments.where('lexemeId').anyOf(candidateIdList).toArray(),
    db.textbookMappings.where('lexemeId').anyOf(candidateIdList).toArray(),
    db.reviewStates.bulkGet(candidateIdList),
  ]);

  const formsByLexeme = new Map<string, Form[]>();
  for (const form of forms) {
    const list = formsByLexeme.get(form.lexemeId) ?? [];
    list.push(form);
    formsByLexeme.set(form.lexemeId, list);
  }

  const readingsByLexeme = new Map<string, Reading[]>();
  for (const reading of readings) {
    const list = readingsByLexeme.get(reading.lexemeId) ?? [];
    list.push(reading);
    readingsByLexeme.set(reading.lexemeId, list);
  }

  const sensesByLexeme = new Map<string, Sense[]>();
  for (const sense of senses) {
    const list = sensesByLexeme.get(sense.lexemeId) ?? [];
    list.push(sense);
    sensesByLexeme.set(sense.lexemeId, list);
  }

  const assignmentsByLexeme = new Map<string, LevelAssignment[]>();
  for (const assignment of assignments) {
    const list = assignmentsByLexeme.get(assignment.lexemeId) ?? [];
    list.push(assignment);
    assignmentsByLexeme.set(assignment.lexemeId, list);
  }

  const mappingsByLexeme = new Map<string, TextbookMapping[]>();
  for (const mapping of textbookMappings) {
    if (mapping.status === 'verified') {
      const list = mappingsByLexeme.get(mapping.lexemeId) ?? [];
      list.push(mapping);
      mappingsByLexeme.set(mapping.lexemeId, list);
    }
  }

  const stateByLexeme = new Map<string, ReviewState>();
  for (const state of reviewStates) {
    if (state) {
      stateByLexeme.set(state.lexemeId, state);
    }
  }

  const nfcQuery = normalizeToNfc(filters.query).normalized;
  const hasQuery = nfcQuery.length > 0;
  const jpQuery = normalizeJapaneseForComparison(nfcQuery);
  const enQuery = normalizeEnglishGlossForComparison(nfcQuery);

  const scoredResults: Array<{ item: VocabularyBrowserItem; rank: number }> = [];

  for (const lexemeId of candidateIdList) {
    const lexeme = lexemeById.get(lexemeId);
    if (!lexeme) continue;

    const entryForms = formsByLexeme.get(lexemeId) ?? [];
    const primaryFormObj =
      entryForms.find((form) => form.id === lexeme.primaryFormId) ??
      entryForms.find((form) => form.isPrimary) ??
      entryForms[0];
    if (!primaryFormObj) continue;

    const alternateForms = entryForms
      .filter((form) => form.id !== primaryFormObj.id)
      .map((form) => form.text);

    const entryReadings = readingsByLexeme.get(lexemeId) ?? [];
    const kanaReadings = entryReadings
      .filter((reading) => reading.readingType === 'kana')
      .map((reading) => reading.text);
    const allReadings = Array.from(new Set(entryReadings.map((reading) => reading.text)));

    const entrySenses = sensesByLexeme.get(lexemeId) ?? [];
    const glosses = Array.from(new Set(entrySenses.flatMap((sense) => sense.glosses)));
    const partOfSpeech = Array.from(new Set(entrySenses.flatMap((sense) => sense.partOfSpeech)));

    if (!matchesPartOfSpeechFilter(partOfSpeech, filters.partOfSpeech)) {
      continue;
    }

    const entryAssignments = assignmentsByLexeme.get(lexemeId) ?? [];
    const sourceLevels = Array.from(new Set(entryAssignments.map((a) => a.level))).sort();

    const verifiedTextbooks = (mappingsByLexeme.get(lexemeId) ?? []).map((mapping) => ({
      textbook: mapping.textbook,
      edition: mapping.edition,
      volume: mapping.volume,
      lesson: mapping.lesson,
    }));

    const item: VocabularyBrowserItem = {
      lexemeId,
      primaryForm: primaryFormObj.text,
      alternateForms,
      primaryReading: kanaReadings[0] ?? allReadings[0] ?? null,
      allReadings,
      glosses,
      partOfSpeech,
      recommendedLevel: lexeme.recommendedLevel,
      sourceLevels,
      topicIds: lexeme.topicIds,
      verifiedTextbooks,
      learningStatus: stateByLexeme.get(lexemeId)?.status ?? 'new',
      lexemeStatus: lexeme.status,
    };

    if (hasQuery) {
      const rank = computeQueryMatchRank(item, jpQuery, enQuery);
      if (rank === null) continue;
      scoredResults.push({ item, rank });
    } else {
      scoredResults.push({ item, rank: 0 });
    }
  }

  scoredResults.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    const keyA = a.item.primaryReading ?? a.item.primaryForm;
    const keyB = b.item.primaryReading ?? b.item.primaryForm;
    const cmp = keyA.localeCompare(keyB, 'ja');
    return cmp !== 0 ? cmp : a.item.lexemeId.localeCompare(b.item.lexemeId);
  });

  const totalMatched = scoredResults.length;
  const totalPages = Math.max(1, Math.ceil(totalMatched / pageSize));
  const safePage = Math.min(requestedPage, totalPages);
  const start = (safePage - 1) * pageSize;
  const items = scoredResults.slice(start, start + pageSize).map((entry) => entry.item);

  return {
    datasetHasEntries: true,
    totalCatalogLexemes,
    totalMatched,
    page: safePage,
    pageSize,
    totalPages,
    items,
  };
}
