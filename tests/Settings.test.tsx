import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from '@/AppRoutes';
import { PreferencesProvider } from '@/context/PreferencesContext';
import { clampDailyTarget, PREFERENCES_STORAGE_KEY } from '@/services/preferencesStorage';

function renderSettings() {
  return render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/settings']}>
        <AppRoutes />
      </MemoryRouter>
    </PreferencesProvider>,
  );
}

describe('SettingsPage and preferences storage', () => {
  it('clamps daily new-word targets within valid bounds', () => {
    expect(clampDailyTarget(0)).toBe(1);
    expect(clampDailyTarget(120)).toBe(50);
    expect(clampDailyTarget(15.6)).toBe(16);
  });

  it('updates theme, daily target, direction, furigana, and resets defaults', async () => {
    const user = userEvent.setup();
    renderSettings();

    const themeGroup = screen.getByRole('radiogroup', { name: /application theme/i });
    await user.click(within(themeGroup).getByRole('radio', { name: 'Dark' }));
    expect(document.documentElement).toHaveClass('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');

    await user.click(screen.getByRole('button', { name: '20' }));
    expect(screen.getByLabelText(/custom daily new-word target/i)).toHaveValue(20);

    await user.click(screen.getByLabelText(/english → japanese/i));
    await user.click(screen.getByLabelText(/show on answer/i));

    const saved = JSON.parse(window.localStorage.getItem(PREFERENCES_STORAGE_KEY) ?? '{}');
    expect(saved).toMatchObject({
      dailyNewWordTarget: 20,
      cardDirection: 'en-ja',
      theme: 'dark',
      furigana: 'on-reveal',
    });

    expect(screen.getByText(/jmdict \/ edrdg/i)).toBeVisible();
    expect(screen.getByText(/tatoeba project/i)).toBeVisible();
    expect(screen.getByText(/genki & minna no nihongo mappings/i)).toBeVisible();

    await user.click(screen.getByRole('button', { name: /reset to defaults/i }));
    expect(screen.getByRole('status')).toHaveTextContent(
      /study and display preferences reset to defaults/i,
    );
    expect(screen.getByLabelText(/custom daily new-word target/i)).toHaveValue(10);
  });
});
