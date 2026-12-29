import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_PREFERENCES } from '@/constants/studyOptions';
import { PreferencesContext } from '@/context/preferencesContextValue';
import {
  applyThemeToDocument,
  normalizePreferences,
  readStoredPreferences,
  resolveTheme,
  writeStoredPreferences,
} from '@/services/preferencesStorage';
import type { ResolvedTheme, UserPreferences } from '@/types/foundation';

interface PreferencesProviderProps {
  children: ReactNode;
  initialPreferences?: UserPreferences;
}

export function PreferencesProvider({ children, initialPreferences }: PreferencesProviderProps) {
  const [preferences, setPreferences] = useState<UserPreferences>(() =>
    initialPreferences ? normalizePreferences(initialPreferences) : readStoredPreferences(),
  );
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() =>
    resolveTheme(preferences.theme),
  );

  useEffect(() => {
    const nextResolved = applyThemeToDocument(preferences.theme);
    setResolvedTheme(nextResolved);
    writeStoredPreferences(preferences);
  }, [preferences]);

  useEffect(() => {
    if (
      preferences.theme !== 'system' ||
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      setResolvedTheme(applyThemeToDocument('system'));
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, [preferences.theme]);

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setPreferences((current) => normalizePreferences({ ...current, ...patch }));
  }, []);

  const toggleTheme = useCallback(() => {
    setPreferences((current) => {
      const activeTheme = resolveTheme(current.theme);
      return {
        ...current,
        theme: activeTheme === 'dark' ? 'light' : 'dark',
      };
    });
  }, []);

  const resetPreferences = useCallback(() => {
    setPreferences({ ...DEFAULT_PREFERENCES });
  }, []);

  const value = useMemo(
    () => ({
      preferences,
      resolvedTheme,
      updatePreferences,
      toggleTheme,
      resetPreferences,
    }),
    [preferences, resolvedTheme, updatePreferences, toggleTheme, resetPreferences],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}
