import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Dexie from 'dexie';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_PREFERENCES } from '@/constants/studyOptions';
import { PreferencesProvider } from '@/context/PreferencesContext';
import { NihongoPathDatabase } from '@/db/nihongoDb';
import { StudyPage } from '@/pages/StudyPage';
import { listReviewLogsForLexeme, saveReviewState } from '@/services/reviewRepository';
import { upsertCatalogMetadata } from '@/services/vocabularyRepository';
import type { UserPreferences } from '@/types/foundation';
import { SYNTHETIC_STUDY_CATALOG } from '../fixtures/studyFixtures';

const createdDbNames: string[] = [];

function createTestDb(): NihongoPathDatabase {
  const name = `nihongo-study-ui-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  createdDbNames.push(name);
  return new NihongoPathDatabase(name);
}

afterEach(async () => {
  while (createdDbNames.length > 0) {
    const name = createdDbNames.pop();
    if (name) {
      await Dexie.delete(name);
    }
  }
});

function renderStudy(
  db: NihongoPathDatabase,
  initialEntry: string,
  prefsOverride: Partial<UserPreferences> = {},
) {
  const prefs: UserPreferences = {
    ...DEFAULT_PREFERENCES,
    ...prefsOverride,
  };
  const fixedNow = () => 1_750_000_000_000;

  return render(
    <PreferencesProvider initialPreferences={prefs}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/study" element={<StudyPage database={db} nowProvider={fixedNow} />} />
        </Routes>
      </MemoryRouter>
    </PreferencesProvider>,
  );
}

describe('StudyPage interactive flashcard sessions', () => {
  it('completes a new-word Japanese -> English session with keyboard and button ratings, persisting locally', async () => {
    const user = userEvent.setup();
    const db = createTestDb();
    await upsertCatalogMetadata(db, SYNTHETIC_STUDY_CATALOG);

    renderStudy(db, '/study?mode=new', {
      defaultLevel: 'N5',
      cardDirection: 'ja-en',
      furigana: 'always',
    });

    // Card 1 of 2 (lex-study-1)
    expect(await screen.findByText('学習一')).toBeVisible();
    expect(screen.getByText('がくしゅういち')).toBeVisible();
    expect(screen.getByRole('button', { name: /good/i })).toBeDisabled();

    // Reveal with keyboard Space
    await user.keyboard(' ');
    expect(await screen.findByText('synthetic card one')).toBeVisible();
    expect(screen.getByText(/first synthetic card note\./i)).toBeVisible();

    // Rate with keyboard '3' (Good)
    await user.keyboard('3');

    // Card 2 of 2 (lex-study-2)
    expect(await screen.findByText('学習二')).toBeVisible();
    await user.click(screen.getByRole('button', { name: /reveal answer/i }));
    expect(await screen.findByText('synthetic card two')).toBeVisible();
    await user.click(screen.getByRole('button', { name: /easy/i }));

    // Session summary
    expect(await screen.findByRole('heading', { name: /session complete/i })).toBeVisible();
    expect(screen.getByText(/reviewed/i)).toBeVisible();

    expect(await listReviewLogsForLexeme(db, 'lex-study-1')).toHaveLength(1);
    expect(await listReviewLogsForLexeme(db, 'lex-study-2')).toHaveLength(1);

    db.close();
  });

  it('runs due-review English -> Japanese session and confirms before exiting with pending progress', async () => {
    const user = userEvent.setup();
    const db = createTestDb();
    await upsertCatalogMetadata(db, SYNTHETIC_STUDY_CATALOG);

    const nowMs = 1_750_000_000_000;
    await saveReviewState(db, {
      lexemeId: 'lex-study-1',
      status: 'learning',
      dueAt: nowMs - 1000,
      intervalDays: 0,
      ease: 2.5,
      repetitions: 0,
      lapses: 0,
    });
    await saveReviewState(db, {
      lexemeId: 'lex-study-2',
      status: 'learning',
      dueAt: nowMs - 500,
      intervalDays: 0,
      ease: 2.5,
      repetitions: 0,
      lapses: 0,
    });

    renderStudy(db, '/study?mode=due', {
      defaultLevel: 'N5',
      cardDirection: 'en-ja',
    });

    // English prompt first
    expect(await screen.findByText('synthetic card one')).toBeVisible();
    await user.click(screen.getByRole('button', { name: /reveal answer/i }));
    expect(await screen.findByText('学習一')).toBeVisible();
    expect(screen.getByText('がくしゅういち')).toBeVisible();

    // Rate card 1 so session has pending progress
    await user.click(screen.getByRole('button', { name: /hard/i }));
    expect(await screen.findByText('synthetic card two')).toBeVisible();

    // Attempt to end session early -> exit confirmation dialog
    await user.click(screen.getByRole('button', { name: /end session/i }));
    const dialog = screen.getByRole('dialog', {
      name: /confirm leaving active study session/i,
    });
    expect(dialog).toBeVisible();

    // Cancel exit keeps active card
    await user.click(within(dialog).getByRole('button', { name: /keep studying/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('synthetic card two')).toBeVisible();

    // Confirm exit transitions to Session paused summary
    await user.click(screen.getByRole('button', { name: /end session/i }));
    await user.click(screen.getByRole('button', { name: /confirm exit/i }));
    expect(await screen.findByRole('heading', { name: /session paused/i })).toBeVisible();

    const logs = await listReviewLogsForLexeme(db, 'lex-study-1');
    expect(logs).toHaveLength(1);
    expect(logs[0]?.direction).toBe('en-ja');
    expect(logs[0]?.rating).toBe('hard');

    db.close();
  });
});
