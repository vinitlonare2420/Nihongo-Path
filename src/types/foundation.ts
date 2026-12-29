export type JlptLevel = 'N5' | 'N4';
export type StudyLevelScope = JlptLevel | 'ALL';
export type CardDirection = 'ja-en' | 'en-ja';
export type SessionMode = 'due' | 'new';
export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';
export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';
export type FuriganaPreference = 'always' | 'on-reveal' | 'off';

export type PartOfSpeechFilter =
  'all' | 'noun' | 'verb' | 'i-adjective' | 'na-adjective' | 'adverb' | 'particle' | 'expression';

export type TopicFilter =
  'all' | 'daily-life' | 'people' | 'time-numbers' | 'travel-places' | 'food-drink' | 'study-work';

export type TextbookFilter = 'all' | 'Genki' | 'Minna no Nihongo';

export type LearningStatusFilter = 'all' | 'new' | 'learning' | 'review' | 'known' | 'suspended';

export interface UserPreferences {
  dailyNewWordTarget: number;
  defaultLevel: StudyLevelScope;
  cardDirection: CardDirection;
  theme: ThemePreference;
  furigana: FuriganaPreference;
}

export interface VocabularyFilterState {
  query: string;
  level: StudyLevelScope;
  partOfSpeech: PartOfSpeechFilter;
  topic: TopicFilter;
  textbook: TextbookFilter;
  status: LearningStatusFilter;
}

export interface DailyReviewActivity {
  dateIso: string;
  label: string;
  reviewCount: number;
}

export interface DatasetStatusSnapshot {
  hasImportedData: boolean;
  datasetVersion: string | null;
  totalLexemes: number;
  n5Count: number;
  n4Count: number;
}

export interface ProgressSnapshot {
  learnedCount: number;
  learningCount: number;
  newCount: number;
  dueCount: number;
  todayReviewedCount: number;
  todayNewCount: number;
  streakDays: number;
  n5LearnedCount: number;
  n4LearnedCount: number;
  recentActivity: DailyReviewActivity[];
}

export interface StudyWorkspaceSnapshot {
  dataset: DatasetStatusSnapshot;
  progress: ProgressSnapshot;
}

/**
 * Persistence boundary ready for Phase 2 Dexie/IndexedDB repositories.
 */
export interface FoundationDataPort {
  readonly backendKind: 'scaffold-local' | 'dexie-indexeddb';
  getWorkspaceSnapshot: () => Promise<StudyWorkspaceSnapshot>;
  loadPreferences: () => Promise<UserPreferences>;
  savePreferences: (preferences: UserPreferences) => Promise<void>;
}
