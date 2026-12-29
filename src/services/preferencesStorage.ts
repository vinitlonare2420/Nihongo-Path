import { DEFAULT_PREFERENCES, MAX_DAILY_TARGET, MIN_DAILY_TARGET } from '@/constants/studyOptions';
import type {
  CardDirection,
  FuriganaPreference,
  ResolvedTheme,
  StudyLevelScope,
  ThemePreference,
  UserPreferences,
} from '@/types/foundation';

export const PREFERENCES_STORAGE_KEY = 'nihongo-path.preferences.v1';

const VALID_LEVELS: ReadonlySet<StudyLevelScope> = new Set(['N5', 'N4', 'ALL']);
const VALID_DIRECTIONS: ReadonlySet<CardDirection> = new Set(['ja-en', 'en-ja']);
const VALID_THEMES: ReadonlySet<ThemePreference> = new Set(['light', 'dark', 'system']);
const VALID_FURIGANA: ReadonlySet<FuriganaPreference> = new Set(['always', 'on-reveal', 'off']);

export function clampDailyTarget(value: number): number {
  if (!Number.isFinite(value)) {
    return DEFAULT_PREFERENCES.dailyNewWordTarget;
  }
  return Math.min(MAX_DAILY_TARGET, Math.max(MIN_DAILY_TARGET, Math.round(value)));
}

export function normalizePreferences(
  input: Partial<UserPreferences> | null | undefined,
): UserPreferences {
  if (!input) {
    return { ...DEFAULT_PREFERENCES };
  }

  return {
    dailyNewWordTarget:
      typeof input.dailyNewWordTarget === 'number'
        ? clampDailyTarget(input.dailyNewWordTarget)
        : DEFAULT_PREFERENCES.dailyNewWordTarget,
    defaultLevel:
      input.defaultLevel && VALID_LEVELS.has(input.defaultLevel)
        ? input.defaultLevel
        : DEFAULT_PREFERENCES.defaultLevel,
    cardDirection:
      input.cardDirection && VALID_DIRECTIONS.has(input.cardDirection)
        ? input.cardDirection
        : DEFAULT_PREFERENCES.cardDirection,
    theme: input.theme && VALID_THEMES.has(input.theme) ? input.theme : DEFAULT_PREFERENCES.theme,
    furigana:
      input.furigana && VALID_FURIGANA.has(input.furigana)
        ? input.furigana
        : DEFAULT_PREFERENCES.furigana,
  };
}

/**
 * Reads lightweight UI preferences synchronously for initial render.
 * Phase 2 will hydrate settings from Dexie IndexedDB while preserving instant theme boot.
 */
export function readStoredPreferences(): UserPreferences {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_PREFERENCES };
  }

  try {
    const raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_PREFERENCES };
    }
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return normalizePreferences(parsed);
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function writeStoredPreferences(preferences: UserPreferences): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    // Ignore storage quota or private-browsing write errors cleanly.
  }
}

export function resolveTheme(theme: ThemePreference): ResolvedTheme {
  if (theme === 'light' || theme === 'dark') {
    return theme;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export function applyThemeToDocument(theme: ThemePreference): ResolvedTheme {
  const resolved = resolveTheme(theme);
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', resolved === 'dark');
    document.documentElement.dataset.theme = resolved;
  }
  return resolved;
}
