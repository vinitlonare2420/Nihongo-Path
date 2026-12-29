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

describe('VocabularyPage and StudyPage', () => {
  it('supports Vocabulary filter selection, reset, and shows curated coverage disclaimer', async () => {
    const user = userEvent.setup();
    renderRoute('/vocabulary');

    expect(
      screen.getAllByText(/jlpt does not publish an exhaustive official word list/i).length,
    ).toBeGreaterThan(0);
    expect(await screen.findByText(/no vocabulary records imported yet/i)).toBeVisible();

    const searchInput = screen.getByLabelText(/search japanese, reading, kanji, or english/i);
    await user.type(searchInput, 'taberu');

    const posSelect = screen.getByLabelText(/part of speech/i);
    await user.selectOptions(posSelect, 'verb');

    const textbookSelect = screen.getByLabelText(/textbook/i);
    await user.selectOptions(textbookSelect, 'Genki');

    expect(screen.getByText(/3 active/i)).toBeVisible();

    await user.click(screen.getByRole('button', { name: /reset filters/i }));
    expect(searchInput).toHaveValue('');
    expect(posSelect).toHaveValue('all');
    expect(textbookSelect).toHaveValue('all');
  });

  it('supports Study mode/direction toggles and structural layout preview without fake words', async () => {
    const user = userEvent.setup();
    renderRoute('/study');

    expect(await screen.findByText(/no due reviews queued yet/i)).toBeVisible();

    const modeGroup = screen.getByRole('radiogroup', { name: /study session mode/i });
    await user.click(within(modeGroup).getByRole('radio', { name: 'New words' }));
    expect(await screen.findByText(/no new words ready to study yet/i)).toBeVisible();

    const directionGroup = screen.getByRole('radiogroup', { name: /flashcard direction/i });
    await user.click(within(directionGroup).getByRole('radio', { name: 'English → Japanese' }));

    await user.click(screen.getByRole('button', { name: /preview card & rating layout/i }));
    expect(screen.getByText(/\[ primary english sense & part of speech \]/i)).toBeVisible();

    const goodBtn = screen.getByRole('button', { name: /good/i });
    expect(goodBtn).toBeDisabled();

    await user.click(screen.getByRole('button', { name: /reveal answer/i }));
    expect(goodBtn).toBeEnabled();
    await user.click(goodBtn);
    expect(screen.getByRole('status')).toHaveTextContent(/previewed rating: good/i);
  });
});
