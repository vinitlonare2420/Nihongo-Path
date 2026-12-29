import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from '@/AppRoutes';
import { PreferencesProvider } from '@/context/PreferencesContext';

function renderAt(initialRoute: string) {
  return render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={[initialRoute]}>
        <AppRoutes />
      </MemoryRouter>
    </PreferencesProvider>,
  );
}

describe('AppShell and route navigation', () => {
  it('renders skip link and navigates across all five primary sections', async () => {
    const user = userEvent.setup();
    renderAt('/');

    expect(screen.getByRole('link', { name: /skip to main content/i })).toHaveAttribute(
      'href',
      '#main-content',
    );

    const primaryNav = screen.getByRole('navigation', { name: /primary navigation/i });
    expect(within(primaryNav).getByRole('link', { name: 'Home' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    await user.click(within(primaryNav).getByRole('link', { name: 'Vocabulary' }));
    expect(screen.getByRole('heading', { level: 1, name: /vocabulary browser/i })).toBeVisible();
    expect(within(primaryNav).getByRole('link', { name: 'Vocabulary' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    await user.click(within(primaryNav).getByRole('link', { name: 'Study' }));
    expect(screen.getByRole('heading', { level: 1, name: /^study$/i })).toBeVisible();

    await user.click(within(primaryNav).getByRole('link', { name: 'Progress' }));
    expect(screen.getByRole('heading', { level: 1, name: /^progress$/i })).toBeVisible();

    await user.click(within(primaryNav).getByRole('link', { name: 'Settings' }));
    expect(screen.getByRole('heading', { level: 1, name: /^settings$/i })).toBeVisible();
  });

  it('renders a helpful 404 fallback route with a link home', async () => {
    const user = userEvent.setup();
    renderAt('/unknown-path');

    expect(screen.getByRole('heading', { level: 2, name: /page not found/i })).toBeVisible();
    await user.click(screen.getByRole('link', { name: /back to home/i }));
    expect(
      screen.getByRole('heading', { level: 1, name: /your daily japanese study path/i }),
    ).toBeVisible();
  });
});
