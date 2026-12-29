import type {
  CardDirection,
  FuriganaPreference,
  LearningStatusFilter,
  PartOfSpeechFilter,
  ReviewRating,
  StudyLevelScope,
  TextbookFilter,
  ThemePreference,
  TopicFilter,
  UserPreferences,
  VocabularyFilterState,
} from '@/types/foundation';

export const COVERAGE_DISCLAIMER =
  'Curated N5/N4 vocabulary, cross-referenced with multiple learning resources. JLPT does not publish an exhaustive official word list.';

export const DEFAULT_PREFERENCES: UserPreferences = {
  dailyNewWordTarget: 10,
  defaultLevel: 'N5',
  cardDirection: 'ja-en',
  theme: 'system',
  furigana: 'always',
};

export const DAILY_TARGET_PRESETS = [5, 10, 15, 20, 30] as const;
export const MIN_DAILY_TARGET = 1;
export const MAX_DAILY_TARGET = 50;

export const INITIAL_VOCABULARY_FILTERS: VocabularyFilterState = {
  query: '',
  level: 'ALL',
  partOfSpeech: 'all',
  topic: 'all',
  textbook: 'all',
  status: 'all',
};

export const STUDY_LEVEL_OPTIONS: ReadonlyArray<{ value: StudyLevelScope; label: string }> = [
  { value: 'N5', label: 'N5' },
  { value: 'N4', label: 'N4' },
  { value: 'ALL', label: 'N5 + N4' },
];

export const VOCABULARY_LEVEL_OPTIONS: ReadonlyArray<{ value: StudyLevelScope; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'N5', label: 'N5' },
  { value: 'N4', label: 'N4' },
];

export const CARD_DIRECTION_OPTIONS: ReadonlyArray<{
  value: CardDirection;
  label: string;
  description: string;
}> = [
  {
    value: 'ja-en',
    label: 'Japanese → English',
    description: 'See Japanese form and reading first, recall English meaning.',
  },
  {
    value: 'en-ja',
    label: 'English → Japanese',
    description: 'See English meaning first, recall Japanese spelling and reading.',
  },
];

export const THEME_OPTIONS: ReadonlyArray<{ value: ThemePreference; label: string }> = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

export const FURIGANA_OPTIONS: ReadonlyArray<{
  value: FuriganaPreference;
  label: string;
  description: string;
}> = [
  {
    value: 'always',
    label: 'Always show',
    description: 'Display kana readings above or beside kanji prompts.',
  },
  {
    value: 'on-reveal',
    label: 'Show on answer',
    description: 'Practice kanji recognition first, then reveal kana reading.',
  },
  {
    value: 'off',
    label: 'Hide readings',
    description: 'Keep prompts reading-free unless expanded in word details.',
  },
];

export const PART_OF_SPEECH_OPTIONS: ReadonlyArray<{ value: PartOfSpeechFilter; label: string }> = [
  { value: 'all', label: 'All parts of speech' },
  { value: 'noun', label: 'Noun' },
  { value: 'verb', label: 'Verb' },
  { value: 'i-adjective', label: 'i-Adjective' },
  { value: 'na-adjective', label: 'na-Adjective' },
  { value: 'adverb', label: 'Adverb' },
  { value: 'particle', label: 'Particle' },
  { value: 'expression', label: 'Expression' },
];

export const TOPIC_OPTIONS: ReadonlyArray<{ value: TopicFilter; label: string }> = [
  { value: 'all', label: 'All topics' },
  { value: 'daily-life', label: 'Daily life' },
  { value: 'people', label: 'People & family' },
  { value: 'time-numbers', label: 'Time & numbers' },
  { value: 'travel-places', label: 'Travel & places' },
  { value: 'food-drink', label: 'Food & drink' },
  { value: 'study-work', label: 'Study & work' },
];

export const TEXTBOOK_OPTIONS: ReadonlyArray<{ value: TextbookFilter; label: string }> = [
  { value: 'all', label: 'All textbooks' },
  { value: 'Genki', label: 'Genki (verified mappings only)' },
  { value: 'Minna no Nihongo', label: 'Minna no Nihongo (verified mappings only)' },
];

export const LEARNING_STATUS_OPTIONS: ReadonlyArray<{
  value: LearningStatusFilter;
  label: string;
}> = [
  { value: 'all', label: 'All statuses' },
  { value: 'new', label: 'New' },
  { value: 'learning', label: 'Learning' },
  { value: 'review', label: 'Review' },
  { value: 'known', label: 'Known' },
  { value: 'suspended', label: 'Suspended' },
];

export const REVIEW_RATINGS: ReadonlyArray<{
  rating: ReviewRating;
  label: string;
  shortcut: string;
  hint: string;
}> = [
  { rating: 'again', label: 'Again', shortcut: '1', hint: 'Reset & review soon' },
  { rating: 'hard', label: 'Hard', shortcut: '2', hint: 'Shorter interval' },
  { rating: 'good', label: 'Good', shortcut: '3', hint: 'Standard interval' },
  { rating: 'easy', label: 'Easy', shortcut: '4', hint: 'Longer interval' },
];

export const PLANNED_DATA_SOURCES: ReadonlyArray<{
  name: string;
  role: string;
  status: string;
  policyNote: string;
}> = [
  {
    name: 'JMdict / EDRDG',
    role: 'Dictionary forms, readings, parts of speech, and English glosses',
    status: 'Pending source import & license attribution check (Phase 3)',
    policyNote: 'Requires retention of current EDRDG license and attribution metadata.',
  },
  {
    name: 'Tatoeba Project',
    role: 'Optional example sentences with per-sentence license filtering',
    status: 'Not imported yet',
    policyNote: 'Contributor license and author attribution will be verified per sentence.',
  },
  {
    name: 'Genki & Minna no Nihongo Mappings',
    role: 'Optional textbook lesson cross-references',
    status: 'Not imported yet',
    policyNote:
      'Proprietary textbook lists/sentences are never scraped or copied. Mappings require verified edition, volume, lesson, and legal verification source.',
  },
];
