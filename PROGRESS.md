# Nihongo Path — Project Progress & Engineering Ledger

> **Mandatory tracking policy:** Update this file:
> 1. Before starting a new development phase.
> 2. After completing a meaningful feature.
> 3. After modifying architecture or database schemas.
> 4. When encountering a blocker.
> 5. Before ending a development session.
> 6. Whenever preparing the project for another agent.
>
> **Rule:** Never mark a feature `Completed` unless it is both implemented in code and verified with tests/checks. Do not treat estimated progress as actual verification status.

---

## Project Information

- **Project:** Nihongo Path
- **Purpose:** Comprehensive, local-first Japanese vocabulary learning web application for JLPT N5 and N4 learners, with source provenance and verified textbook mappings (`Genki`, `Minna no Nihongo`).
- **Current development phase:** Phase 4 — Vocabulary browser (`antigravity-prompts/04-vocabulary-browser.md`) **verified** (`typecheck`, `lint`, `format:check`, `vitest` 30/30, `vite build` all passing); awaiting approval for Phase 5 (`antigravity-prompts/05-word-details.md`).
- **Current development agent/tool:** Google Antigravity
- **Last updated:** 2026-12-30

---

## Overall Progress

- **Completed phases:**
  - `Phase 1` — Scaffold and UI Foundation (`antigravity-prompts/01-scaffold.md`) *(verified: TypeScript, ESLint, Prettier, 4 Vitest suites / 8 tests, Vite build; live dev-server browser walkthrough optional)*
  - `Phase 2` — Domain model, Zod schemas, and Dexie/IndexedDB layer (`antigravity-prompts/02-data-layer.md`) *(verified: TypeScript, ESLint, Prettier, 7 Vitest suites / 17 tests, Vite build)*
  - `Phase 3` — Vocabulary import and data-quality pipeline (`antigravity-prompts/03-import-pipeline.md`) *(verified: TypeScript, ESLint, Prettier, 9 Vitest suites / 25 tests, Vite build)*
  - `Phase 4` — Vocabulary browser (`antigravity-prompts/04-vocabulary-browser.md`) *(verified: TypeScript, ESLint, Prettier, 11 Vitest suites / 30 tests, Vite build)*
- **Current phase:** Ready for `Phase 5 — Word detail view and provenance display` (`antigravity-prompts/05-word-details.md`), pending user approval.
- **Pending phases:**
  - `Phase 5` — Word detail view and provenance display (`antigravity-prompts/05-word-details.md`)
  - `Phase 6` — Flashcard learning session engine (`antigravity-prompts/06-flashcards.md`)
  - `Phase 7` — Deterministic spaced repetition scheduler (`antigravity-prompts/07-srs.md`)
  - `Phase 8` — Dashboard and adaptive daily study plan (`antigravity-prompts/08-dashboard-plan.md`)
  - `Phase 9` — PWA and offline support (`antigravity-prompts/09-pwa-offline.md`)
  - `Phase 10` — Verified textbook organization and mappings (`antigravity-prompts/10-textbook-mapping.md`)
  - `Phase 11` — Accessibility, responsive QA, data quality, and release audit (`antigravity-prompts/11-release-audit.md`)
- **Percentage estimate (estimate only, not verified completion):** ~36%–41% of overall MVP scope (Phases 1–4 verified; Phases 5–11 word detail, flashcards, SRS engine, daily plan, PWA caching, textbook mappings, and release audit remain).

---

## Feature Checklist

Allowed statuses: `Not started` | `In progress` | `Completed` | `Blocked`

| Feature | Status | Notes |
|---|---|---|
| React/TypeScript foundation | Completed | Strict `tsconfig.json`, `tsc --noEmit`, `eslint .`, `prettier --check .`, `vite build`, and Vitest verified across Phases 1–4. |
| Navigation and page layout | Completed | `AppShell` with skip link, desktop/tablet top nav, mobile bottom tab bar, 5 routes + 404 fallback, and light/dark theme switcher verified via `AppNavigation.test.tsx` and `vite build`. |
| Dashboard | In progress | Phase 1 `HomePage` scaffold UI verified; Phase 8 adaptive daily plan and live IndexedDB data wiring pending. |
| Vocabulary browser | Completed | Indexed Dexie queries (`vocabularyBrowserService.ts`), result cards (`VocabularyResultCard.tsx`), N5/N4/All level & source-assignment filtering, search across forms/readings/kanji/English (NFC), POS/topic/verified-textbook/status filters, pagination, loading/error/empty/no-results states, and 5 new tests verified. |
| Vocabulary data pipeline | Completed | Phase 3 Zod import schemas, NFC normalization (`unicode.ts`), provenance/license/textbook-policy verification, duplicate/conflict/missing-provenance reporting, empty starter dataset, idempotent versioned imports (`importPipeline.ts`), and 8 new tests verified. |
| Vocabulary details | Not started | Scheduled for Phase 5 (`antigravity-prompts/05-word-details.md`). |
| Flashcards | In progress | Phase 1 `StudyPage` UI (`ja-en`/`en-ja`, `due`/`new`, rating controls, structural layout preview) verified; Phase 6 session engine pending. |
| Spaced repetition | Not started | Scheduled for Phase 7 (`antigravity-prompts/07-srs.md`). |
| Progress tracking | In progress | Phase 1 `ProgressPage` UI verified; `getProgressSnapshot` repository verified in Phase 2 tests. Phase 8 UI wiring pending. |
| Daily study goals | In progress | Preferences UI verified in Phase 1; `settingsRepository` verified in Phase 2 tests. Phase 8 adaptive recalculation pending. |
| IndexedDB persistence | Completed | Domain types, Zod schemas, Dexie v1→v2 database/migrations, repositories, `createDexieDataPort`, synthetic test fixture, and 3 DB test suites verified (`typecheck`, `lint`, `vitest`, `build`). |
| PWA/offline support | Not started | Scheduled for Phase 9 (`antigravity-prompts/09-pwa-offline.md`). |
| Textbook organization | Not started | Browser filters verified Genki / Minna no Nihongo mappings only; full textbook import format and lesson organization UI belong to Phase 10 (`antigravity-prompts/10-textbook-mapping.md`). |
| Testing and release audit | In progress | Phases 1–4 Vitest + RTL suites verified (`11` test files, `30/30` tests passing); Phase 11 full release audit pending. |

---

## Technical Record

### Technology Stack
- **Implemented in `package.json`:** React `^18.3.1`, TypeScript `^5.7.2` (strict), Vite `^6.0.7`, Tailwind CSS `^3.4.17`, React Router DOM `^6.28.0`, Lucide React `^0.469.0`, Dexie `^4.0.10`, Zod `^3.24.1`, Vitest `^2.1.8`, `fake-indexeddb` `^6.0.0`, `@testing-library/dom` `^10.4.0`, `@testing-library/react` `^16.1.0`, `@testing-library/jest-dom` `^6.6.3`, `@testing-library/user-event` `^14.5.2`, `jsdom` `^25.0.1`, ESLint `^9.17.0`, Prettier `^3.4.2`.
- **Planned for later phases (not installed yet):** `vite-plugin-pwa` / Workbox (Phase 9).

### Important Architectural Decisions
- **Local-first MVP:** No authentication, user accounts, cloud sync, Supabase, or backend APIs.
- **No fabricated data:** Zero fake vocabulary rows in production UI. `src/data/starterDataset.ts` provides only `STARTER_EMPTY_DATASET` (`0.0.0-empty`), while synthetic fixtures stay strictly in `tests/fixtures/`.
- **Indexed vocabulary queries:** `queryVocabularyBrowser` narrows candidate `lexemeId` sets via Dexie indexes (`lexemes.status`, `lexemes.recommendedLevel`, `levelAssignments.level`, `lexemes.*topicIds`, `textbookMappings.textbook`, `reviewStates.status`), excludes `unverified` and `rejected` entries, filters textbook matches strictly to `status === 'verified'`, preserves source-level disagreements, ranks NFC-normalized Japanese/English queries, and paginates (`pageSize = 24`).
- **Dexie-ready port:** `FoundationDataPort` is implemented by both `foundationDataPort` (Phase 1 empty baseline) and `createDexieDataPort` (Phase 2 IndexedDB adapter).
- **Non-destructive metadata upserts & idempotent imports:** `upsertCatalogMetadata` excludes `reviewStates` and `reviewLogs`; `importVocabularyBatch` skips identical `(datasetVersion, checksum)` repeats unless forced.
- **Testability:** `tests/setup.ts` loads `fake-indexeddb/auto`, registers `@testing-library/jest-dom/matchers`, and supplies a Node 26 `localStorage` polyfill; `VocabularyPage` accepts optional `database` and `pageSize` props for deterministic test isolation.

### Database / Schema Changes
- **v1 (`SCHEMA_V1_STORES`):** Created all 12 tables from `docs/DATABASE_SCHEMA.md`.
- **v2 (`SCHEMA_V2_STORES`):** Added `lexemes.updatedAt`, `textbookMappings.status`, and `reviewStates.[status+dueAt]` compound index.
- **Phase 4:** No schema change required; queries utilize existing v2 indexes cleanly.

### Important Files Created or Modified
- **App & Config (Phase 1):** `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `tailwind.config.ts`, `postcss.config.js`, `eslint.config.js`, `.prettierrc`, `.prettierignore`, `.gitignore`, `index.html`
- **Source (`src/`):** Phase 1 UI/layout/context/constants, Phase 2 types/schemas/DB/repositories, Phase 3 `src/services/import/*`, `src/schemas/importPipeline.ts`, `src/data/starterDataset.ts`, and Phase 4 `src/services/vocabularyBrowserService.ts`, `src/components/vocabulary/VocabularyResultCard.tsx`, updated `src/pages/VocabularyPage.tsx`.
- **Tests (`tests/`):** Phase 1–3 suites plus Phase 4 `tests/fixtures/browserFixtures.ts`, `tests/browser/vocabularyBrowserService.test.ts`, `tests/browser/VocabularyPage.test.tsx`, and updated `tests/setup.ts` / `tests/VocabularyAndStudy.test.tsx`.
- **Governance, Progress & Handover:** `PROGRESS.md`, `docs/AGENT_HANDOVER.md`, `antigravity-prompts/00-resume-or-handover.md`, `.agents/rules/nihongo-path.md`.

### Commands Needed to Run the Project
```powershell
npm install
npm run dev
npm run typecheck
npm run lint
npm run format:check
npm run test
npm run build
```

### Environment Requirements
- **Node.js & npm:** Verified present (`node`, `npm`, `npx` detected on `PATH`).
- **Windows shell / PATH requirement:** Antigravity's `run_command` tool invokes `powershell`, which requires `C:\Windows\System32\WindowsPowerShell\v1.0` and `C:\Windows\System32` on `%PATH%`.
- **GitHub repository:** `https://github.com/vinitlonare2420/Nihongo-Path.git` (`main` synced at `32fa65b` prior to post-audit pagination/accessibility fix).

---

## Testing Record

- **Phase 4 verification (verified 2026-12-30):**
  - `tsc --noEmit`: **Passed** (`EXIT: 0`).
  - `eslint .`: **Passed** (`EXIT: 0`, 0 errors, 0 warnings).
  - `prettier --check .`: **Passed** (`EXIT: 0`).
  - `vitest run`: **Passed** (`EXIT: 0`, `11` test files, `30/30` tests passing: `unicode` 3, `database` 2, `schemas` 4, `importPipeline` 5, `repositories` 3, `vocabularyBrowserService` 3, `HomeAndProgress` 2, `AppNavigation` 2, `VocabularyPage` 2, `Settings` 2, `VocabularyAndStudy` 2).
  - `vite build`: **Passed** (`EXIT: 0`, 1615 modules transformed, built `dist/` in 1.86s).
- **Known bugs and blockers:**
  1. `run_command` still fails with `exec: "d:\\Nihongo-Path\\powershell": executable file not found in %PATH%`; verification ran directly via `node` against installed `node_modules/` binaries.

---

## Agent Handover

### Exact Next Task
Await user approval, then implement **Phase 5 — Word detail** (`antigravity-prompts/05-word-details.md`), adding `/vocabulary/:lexemeId` detail view with forms, readings, senses, POS, usage notes, licensed examples, verified textbook mappings, source/license attribution, and `Add to study` / `Mark known` actions.

### Files the Next Agent Should Inspect
1. `README.md`, `.agents/rules/nihongo-path.md`, `PROGRESS.md`, `docs/AGENT_HANDOVER.md`
2. `docs/UI_UX_PLAN.md`, `docs/VOCABULARY_DATA_PLAN.md`, `docs/DATABASE_SCHEMA.md`
3. `src/AppRoutes.tsx`, `src/pages/VocabularyPage.tsx`, `src/components/vocabulary/VocabularyResultCard.tsx`, `src/services/vocabularyRepository.ts`, `src/services/reviewRepository.ts`
4. `antigravity-prompts/05-word-details.md`

---

## Change History

### 2026-12-29 — Phase 1 Scaffold Implementation (Unverified)
- **Work completed:** Built initial React + TypeScript + Vite + Tailwind CSS + React Router foundation with responsive `AppShell`, light/dark theme system, Japanese font fallbacks, `Home`, `Vocabulary`, `Study`, `Progress`, `Settings`, and `NotFound` pages, Dexie-ready `FoundationDataPort` interface, and 4 Vitest + RTL test files.
- **Files changed:** `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `tailwind.config.ts`, `postcss.config.js`, `eslint.config.js`, `.prettierrc`, `.prettierignore`, `.gitignore`, `index.html`, `src/**`, `tests/**`.
- **Tests performed:** Attempted `npm install` + `typecheck` + `lint` + `test` via `run_command`; blocked by `powershell` missing from `%PATH%`.
- **Remaining work:** Run `npm install` and all verification commands, verify responsive views, then proceed to Phase 2 upon approval.

### 2026-12-29 — Skill Integration, Persistent Progress Tracking & Agent Handover
- **Work completed:** Inspected current workspace state without altering app code; created `PROGRESS.md`, `docs/AGENT_HANDOVER.md`, and `antigravity-prompts/00-resume-or-handover.md`; updated `.agents/rules/nihongo-path.md` with permanent progress, handover, skill-transparency, and data-integrity rules.
- **Files changed:** `PROGRESS.md`, `docs/AGENT_HANDOVER.md`, `antigravity-prompts/00-resume-or-handover.md`, `.agents/rules/nihongo-path.md`.
- **Tests performed:** Verified file inventory and attempted command checks; `run_command` remains blocked on missing `powershell` in `%PATH%`, and `node_modules/` is still absent.
- **Remaining work:** Complete Phase 1 dependency installation and verification in a working shell environment before starting Phase 2.

### 2026-12-29 — Verification Check & Tooling Fixes (Partial Pass)
- **Work completed:** Detected `node_modules/` and `package-lock.json` installed by user; attempted `run_command` (still blocked on `powershell` missing from `%PATH%`); ran `tsc`, `eslint`, `prettier`, `vitest`, and `vite build` via `node`; fixed `vitest.config.ts` Vite 5/6 plugin type clash, added `"@testing-library/dom": "^10.4.0"` to `package.json`, scoped `.prettierignore` to ignore docs/skills/ledger, and formatted `src/` and `tests/` with Prettier.
- **Files changed:** `package.json`, `vitest.config.ts`, `.prettierignore`, formatted files in `src/`, `PROGRESS.md`.
- **Tests performed:** `eslint .` (pass), `prettier --check .` (pass), `vite build` (pass), `tsc --noEmit` (0 errors in `src/` & configs; 8 errors in `tests/` due to missing `@testing-library/dom`), `vitest run` (4 suites failed to load missing `@testing-library/dom`).
- **Remaining work:** Run `npm install` to install `@testing-library/dom`, then re-run `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`, and `npm run dev` to finish verifying Phase 1.

### 2026-12-30 — Phase 1 Verification Passing & GitHub Sync
- **Work completed:** Confirmed `@testing-library/dom` installed; updated `tests/setup.ts` to register `@testing-library/jest-dom/matchers` explicitly on Vitest `expect` and provide an in-memory `localStorage` polyfill for Node `v26.15.0`; refined `tests/HomeAndProgress.test.tsx` text selector for `Learned words` / `Learning words`; verified full check suite cleanly; confirmed Git repo synced to `https://github.com/vinitlonare2420/Nihongo-Path.git` (`main` → `origin/main` at `9df9e60`).
- **Files changed:** `tests/setup.ts`, `tests/HomeAndProgress.test.tsx`, `PROGRESS.md`.
- **Tests performed:** `tsc --noEmit` (pass), `eslint .` (pass), `prettier --check .` (pass), `vitest run` (`4` files, `8/8` tests pass), `vite build` (pass, `dist/` built).
- **Remaining work:** Proceed to Phase 2 (`antigravity-prompts/02-data-layer.md`).

### 2026-12-30 — Phase 2 Domain Model, Zod Schemas & Dexie Database
- **Work completed:** Added `dexie`, `zod`, and `fake-indexeddb` to `package.json`; implemented domain types, strict Zod schemas with cross-reference validation, Dexie `NihongoPathDatabase` with v1→v2 non-destructive migrations, vocabulary/review/settings repositories, `createDexieDataPort`, synthetic test-only fixture, and 3 new test suites (`schemas`, `database`, `repositories`).
- **Files changed:** `package.json`, `src/types/vocabulary.ts`, `src/schemas/vocabulary.ts`, `src/db/migrations.ts`, `src/db/nihongoDb.ts`, `src/services/vocabularyRepository.ts`, `src/services/reviewRepository.ts`, `src/services/settingsRepository.ts`, `src/services/dexieDataPort.ts`, `tests/fixtures/syntheticVocabularyFixture.ts`, `tests/db/schemas.test.ts`, `tests/db/database.test.ts`, `tests/db/repositories.test.ts`, `PROGRESS.md`.
- **Tests performed:** `prettier --check .` (pass), `eslint .` (pass); full checks completed after `npm install` below.
- **Remaining work:** Verified in the session below.

### 2026-12-30 — Phase 2 Verification Passing
- **Work completed:** Confirmed `dexie`, `zod`, and `fake-indexeddb` installed; verified all Phase 1 and Phase 2 checks cleanly; marked `Phase 2` and `IndexedDB persistence` as `Completed` in `PROGRESS.md` (pushed as `7058c95`).
- **Files changed:** `PROGRESS.md`.
- **Tests performed:** `tsc --noEmit` (pass), `eslint .` (pass), `prettier --check .` (pass), `vitest run` (`7` files, `17/17` tests pass), `vite build` (pass).
- **Remaining work:** Proceed to Phase 3 (`antigravity-prompts/03-import-pipeline.md`).

### 2026-12-30 — Phase 3 Vocabulary Import & Data-Quality Pipeline
- **Work completed:** Implemented `normalizeToNfc` / deterministic checksums (`unicode.ts`), Zod import batch/record schemas (`importPipeline.ts`), validation + provenance/license/textbook-policy checks + duplicate & reading/meaning/level conflict detection + idempotent versioned import (`services/import/importPipeline.ts`), empty starter dataset (`starterDataset.ts`), test fixtures, and 8 unit/integration tests (`unicode.test.ts`, `importPipeline.test.ts`). Pushed as `ed4199e`.
- **Files changed:** `src/services/import/unicode.ts`, `src/schemas/importPipeline.ts`, `src/services/import/importPipeline.ts`, `src/data/starterDataset.ts`, `tests/fixtures/importFixtures.ts`, `tests/import/unicode.test.ts`, `tests/import/importPipeline.test.ts`, `PROGRESS.md`.
- **Tests performed:** `tsc --noEmit` (pass), `eslint .` (pass), `prettier --check .` (pass), `vitest run` (`9` files, `25/25` tests pass), `vite build` (pass, `dist/` built).
- **Remaining work:** Proceed to Phase 4 (`antigravity-prompts/04-vocabulary-browser.md`).

### 2026-12-30 — Phase 4 Vocabulary Browser
- **Work completed:** Built `queryVocabularyBrowser` (`vocabularyBrowserService.ts`) using Dexie indexes for level/assignments/topic/verified-textbook/learning-status filtering, NFC-normalized search across forms/kanji/readings/English, and pagination; created `VocabularyResultCard.tsx`; wired `VocabularyPage.tsx` with loading, error, empty-dataset, no-results, pagination, and clear-search states; added `tests/fixtures/browserFixtures.ts`, `tests/browser/vocabularyBrowserService.test.ts`, and `tests/browser/VocabularyPage.test.tsx`; added `fake-indexeddb/auto` to `tests/setup.ts`. Pushed as `32fa65b`.
- **Files changed:** `src/services/vocabularyBrowserService.ts`, `src/components/vocabulary/VocabularyResultCard.tsx`, `src/pages/VocabularyPage.tsx`, `tests/setup.ts`, `tests/VocabularyAndStudy.test.tsx`, `tests/fixtures/browserFixtures.ts`, `tests/browser/vocabularyBrowserService.test.ts`, `tests/browser/VocabularyPage.test.tsx`, `PROGRESS.md`.
- **Tests performed:** `tsc --noEmit` (pass), `eslint .` (pass), `prettier --check .` (pass), `vitest run` (`11` files, `30/30` tests pass), `vite build` (pass, `dist/` built in 1.86s).
- **Remaining work:** Proceed to Phase 5 (`antigravity-prompts/05-word-details.md`).

### 2026-12-30 — Complete Mid-Project Audit & Pagination Focus Fix
- **Work completed:** Audited Git sync (`32fa65b` on `main` and `origin/main`), static security/policy compliance across `src/` and `index.html`, dependencies (`package.json`), and all build/test suites. Caught and fixed a keyboard-focus / unmount race bug where `VocabularyPage.tsx` unmounted `<section aria-label="Vocabulary results">` and `<nav>` during subsequent filter/page transitions (`hasLoadedOnce` now keeps results mounted with `aria-busy={isLoading}`).
- **Files changed:** `src/pages/VocabularyPage.tsx`, `tests/browser/VocabularyPage.test.tsx`, `PROGRESS.md`.
- **Tests performed:** `tsc --noEmit` (pass), `eslint .` (pass), `prettier --check .` (pass), `vitest run` (`11` files, `30/30` tests pass), `vite build` (pass, `dist/` built in 1.91s); static regex scan found 0 XSS/eval/external URL/auth/NFKC/fixture-leak issues.
- **Remaining work:** Commit/push the audit fix, and await user approval before Phase 5 (`antigravity-prompts/05-word-details.md`).
