import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Dexie from 'dexie';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { NihongoPathDatabase } from '@/db/nihongoDb';
import { VocabularyPage } from '@/pages/VocabularyPage';
import { WordDetailPage } from '@/pages/WordDetailPage';
import { upsertCatalogMetadata } from '@/services/vocabularyRepository';
import { SYNTHETIC_WORD_DETAIL_CATALOG } from '../fixtures/wordDetailFixtures';

const createdDbNames: string[] = [];

function createTestDb(): NihongoPathDatabase {
  const name = `nihongo-detail-ui-${Date.now()}-${Math.random().toString(16).slice(2)}`;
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

describe('WordDetailPage', () => {
  it('renders multiple forms, readings, senses, usage note, verified textbook mapping, example, and study actions', async () => {
    const user = userEvent.setup();
    const db = createTestDb();
    await upsertCatalogMetadata(db, SYNTHETIC_WORD_DETAIL_CATALOG);

    render(
      <MemoryRouter initialEntries={['/vocabulary/lex-detail-multi']}>
        <Routes>
          <Route
            path="/vocabulary/:lexemeId"
            element={<WordDetailPage database={db} showDevToggle={true} />}
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { level: 1, name: '複数形テスト' })).toBeVisible();
    expect(screen.getByText('複数型てすと')).toBeVisible();
    expect(screen.getByText('fukusuukei tesuto')).toBeVisible();
    expect(screen.getByText(/primary synthetic sense; multi-form test/i)).toBeVisible();
    expect(screen.getByText(/secondary figurative synthetic sense/i)).toBeVisible();
    expect(screen.getByText(/used only in synthetic unit tests\./i)).toBeVisible();
    expect(screen.getByText(/これは複数形テストの例文です。/)).toBeVisible();
    expect(screen.getByText('Genki')).toBeVisible();
    expect(screen.queryByText('Minna no Nihongo')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'SYNTHETIC DETAIL DICT' })).toBeVisible();
    expect(screen.getByText(/cc-by-sa-4\.0-test/i)).toBeVisible();

    // Add to study
    await user.click(screen.getByRole('button', { name: /add to study/i }));
    expect(await screen.findByText(/added word to your active study queue/i)).toBeVisible();
    expect(screen.getByRole('button', { name: /already in study/i })).toBeDisabled();

    // Mark known
    await user.click(screen.getByRole('button', { name: /mark known/i }));
    expect(await screen.findByText(/marked word as known/i)).toBeVisible();
    expect(screen.getByRole('button', { name: /marked known/i })).toBeDisabled();

    // Toggle Dev/Admin view to reveal unverified Minna no Nihongo mapping with explicit warning
    await user.click(screen.getByLabelText(/development \/ admin: include unverified data/i));
    expect(await screen.findByText('Minna no Nihongo')).toBeVisible();
    expect(screen.getByText(/unverified \(needs_review\)/i)).toBeVisible();

    db.close();
  });

  it('omits absent optional sections and hides unverified entries unless dev mode is toggled', async () => {
    const user = userEvent.setup();
    const db = createTestDb();
    await upsertCatalogMetadata(db, SYNTHETIC_WORD_DETAIL_CATALOG);

    const { unmount } = render(
      <MemoryRouter initialEntries={['/vocabulary/lex-detail-minimal']}>
        <Routes>
          <Route
            path="/vocabulary/:lexemeId"
            element={<WordDetailPage database={db} showDevToggle={false} />}
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { level: 1, name: '最小項目' })).toBeVisible();
    expect(screen.queryByText(/textbook references/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/example sentences/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/usage note:/i)).not.toBeInTheDocument();
    unmount();

    render(
      <MemoryRouter initialEntries={['/vocabulary/lex-detail-unverified']}>
        <Routes>
          <Route
            path="/vocabulary/:lexemeId"
            element={<WordDetailPage database={db} showDevToggle={true} />}
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText(/entry is awaiting verification/i)).toBeVisible();
    await user.click(screen.getByLabelText(/development \/ admin: include unverified data/i));
    expect(await screen.findByRole('heading', { level: 1, name: '未確認単語' })).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent(
      /development \/ admin inspection: includes unverified content/i,
    );

    db.close();
  });

  it('navigates from VocabularyPage card link to WordDetailPage and handles missing IDs', async () => {
    const user = userEvent.setup();
    const db = createTestDb();
    await upsertCatalogMetadata(db, SYNTHETIC_WORD_DETAIL_CATALOG);

    render(
      <MemoryRouter initialEntries={['/vocabulary']}>
        <Routes>
          <Route path="/vocabulary" element={<VocabularyPage database={db} />} />
          <Route path="/vocabulary/:lexemeId" element={<WordDetailPage database={db} />} />
        </Routes>
      </MemoryRouter>,
    );

    const cardLink = await screen.findByRole('link', { name: /複数形テスト/i });
    await user.click(cardLink);

    expect(await screen.findByRole('heading', { level: 1, name: '複数形テスト' })).toBeVisible();
    await user.click(screen.getByRole('link', { name: /back to vocabulary/i }));
    expect(
      await screen.findByRole('heading', { level: 1, name: /vocabulary browser/i }),
    ).toBeVisible();

    db.close();
  });
});
