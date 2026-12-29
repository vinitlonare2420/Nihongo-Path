import { createContext } from 'react';
import type { ResolvedTheme, UserPreferences } from '@/types/foundation';

export interface PreferencesContextValue {
  preferences: UserPreferences;
  resolvedTheme: ResolvedTheme;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  toggleTheme: () => void;
  resetPreferences: () => void;
}

export const PreferencesContext = createContext<PreferencesContextValue | null>(null);
