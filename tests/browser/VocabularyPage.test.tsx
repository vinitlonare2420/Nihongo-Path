import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Dexie from 'dexie';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { NihongoPathDatabase } from '@/db/nihongoDb';
import { VocabularyPage } from '@/pages/VocabularyPage';
import { upsertCatalogMetadata } from '@/services/vocabularyRepository';
import { SYNTHETIC_BROWSER_CATALOG } from '../fixtures/browserFixtures';

const createdDbNames: string[] = [];

function createTestDb(): NihongoPathDatabase {
  const name = `nihongo-vocab-ui-${Date.now()}-${Math.random().toString(16).slice(2)}`;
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

describe('VocabularyPage with IndexedDB integration', () => {
  it('renders loading and empty-dataset states when no verified entries exist', async () => {
    const db = createTestDb();
    render(
      <MemoryRouter>
        <VocabularyPage database={db} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('status')).toHaveTextContent(/loading local vocabulary index/i);
    expect(await screen.findByText(/no vocabulary records imported yet/i)).toBeVisible();

    db.close();
  });

  it('displays indexed results, supports search/filters, no-results recovery, and pagination', async () => {
    const user = userEvent.setup();
    const db = createTestDb();
    await upsertCatalogMetadata(db, SYNTHETIC_BROWSER_CATALOG);

    render(
      <MemoryRouter>
        <VocabularyPage database={db} pageSize={2} />
      </MemoryRouter>,
    );

    const list = await screen.findByRole('list', { name: /vocabulary list/i });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    const paginationNav = await screen.findByRole('navigation', {
      name: /vocabulary pagination/i,
    });
    expect(within(paginationNav).getByText(/page 1 of 2/i)).toBeVisible();

    // Paginate to page 2
    await user.click(screen.getByRole('button', { name: /next/i }));
    const updatedNav = await screen.findByRole('navigation', {
      name: /vocabulary pagination/i,
    });
    expect(await within(updatedNav).findByText(/page 2 of 2/i)).toBeVisible();
    expect(
      within(screen.getByRole('list', { name: /vocabulary list/i })).getAllByRole('listitem'),
    ).toHaveLength(1);

    // Search for an English gloss and verify card details render
    const searchInput = screen.getByLabelText(/search japanese, reading, kanji, or english/i);
    await user.type(searchInput, 'practice');

    expect(await screen.findByText('練習漢字')).toBeVisible();
    expect(screen.getByText('れんしゅうかんじ')).toBeVisible();
    expect(screen.getByText('to practice writing')).toBeVisible();
    expect(screen.getByText(/sources: n4\/n5/i)).toBeVisible();
    expect(screen.getByText(/minna no nihongo · l26/i)).toBeVisible();

    // Filter to a mismatching POS -> shows no-results state (distinct from empty-dataset)
    await user.selectOptions(screen.getByLabelText(/part of speech/i), 'adverb');
    expect(await screen.findByText(/no vocabulary matches your current filters/i)).toBeVisible();

    // Reset all filters recovers the full verified dataset
    await user.click(screen.getByRole('button', { name: /reset all filters/i }));
    expect(await screen.findByText('3 matching')).toBeVisible();

    db.close();
  });
});
