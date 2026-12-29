import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from '@/AppRoutes';
import { PreferencesProvider } from '@/context/PreferencesContext';

function renderRoute(initialRoute: string) {
  return render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={[initialRoute]}>
        <AppRoutes />
      </MemoryRouter>
    </PreferencesProvider>,
  );
}

describe('HomePage and ProgressPage', () => {
  it('renders Home dashboard metrics, level toggle, and honest empty states', async () => {
    const user = userEvent.setup();
    renderRoute('/');

    expect(
      screen.getByRole('heading', { level: 1, name: /your daily japanese study path/i }),
    ).toBeVisible();
    expect(screen.getByText(/no dataset imported yet/i)).toBeVisible();
    expect(screen.getByRole('progressbar', { name: /daily progress/i })).toHaveAttribute(
      'aria-valuenow',
      '0',
    );
    expect(screen.getByRole('link', { name: /continue studying/i })).toHaveAttribute(
      'href',
      '/study',
    );
    expect(screen.getByText(/10 \/ day/i)).toBeVisible();
    expect(await screen.findByText(/vocabulary database is not loaded yet/i)).toBeVisible();

    const levelGroup = screen.getByRole('radiogroup', { name: /select jlpt study level/i });
    const n4Option = within(levelGroup).getByRole('radio', { name: 'N4' });
    await user.click(n4Option);
    expect(n4Option).toHaveAttribute('aria-checked', 'true');
  });

  it('renders Progress page with zeroed empty states and N5/N4 breakdown', async () => {
    renderRoute('/progress');

    expect(screen.getByRole('heading', { level: 1, name: /^progress$/i })).toBeVisible();
    expect(screen.getByText('Learned words')).toBeVisible();
    expect(screen.getByText('Learning words')).toBeVisible();
    expect(screen.getByRole('progressbar', { name: /jlpt n5 curated collection/i })).toBeVisible();
    expect(screen.getByRole('progressbar', { name: /jlpt n4 curated collection/i })).toBeVisible();
    expect(screen.getByText(/no review activity recorded yet/i)).toBeVisible();
    expect(await screen.findByText(/no progress statistics recorded yet/i)).toBeVisible();
  });
});
