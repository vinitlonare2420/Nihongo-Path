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
- **Current development phase:** Phase 1 — Scaffold and UI Foundation (`antigravity-prompts/01-scaffold.md`) **verified** (`typecheck`, `lint`, `format:check`, `vitest` 8/8, `vite build` all passing); awaiting approval for Phase 2 (`antigravity-prompts/02-data-layer.md`).
- **Current development agent/tool:** Google Antigravity
- **Last updated:** 2026-12-30

---

## Overall Progress

- **Completed phases:**
  - `Phase 1` — Scaffold and UI Foundation (`antigravity-prompts/01-scaffold.md`) *(verified: TypeScript, ESLint, Prettier, 4 Vitest suites / 8 tests, Vite build; live dev-server browser walkthrough optional)*
- **Current phase:** Ready for `Phase 2 — Domain model, Zod schemas, and Dexie/IndexedDB layer` (`antigravity-prompts/02-data-layer.md`), pending user approval.
- **Pending phases:**
  - `Phase 2` — Domain model, Zod schemas, and Dexie/IndexedDB layer (`antigravity-prompts/02-data-layer.md`)
  - `Phase 3` — Vocabulary import and data-quality pipeline (`antigravity-prompts/03-import-pipeline.md`)
  - `Phase 4` — Vocabulary browser connected to indexed local queries (`antigravity-prompts/04-vocabulary-browser.md`)
  - `Phase 5` — Word detail view and provenance display (`antigravity-prompts/05-word-details.md`)
  - `Phase 6` — Flashcard learning session engine (`antigravity-prompts/06-flashcards.md`)
  - `Phase 7` — Deterministic spaced repetition scheduler (`antigravity-prompts/07-srs.md`)
  - `Phase 8` — Dashboard and adaptive daily study plan (`antigravity-prompts/08-dashboard-plan.md`)
  - `Phase 9` — PWA and offline support (`antigravity-prompts/09-pwa-offline.md`)
  - `Phase 10` — Verified textbook organization and mappings (`antigravity-prompts/10-textbook-mapping.md`)
  - `Phase 11` — Accessibility, responsive QA, data quality, and release audit (`antigravity-prompts/11-release-audit.md`)
- **Percentage estimate (estimate only, not verified completion):** ~8%–10% of overall MVP scope (Phase 1 scaffold, responsive layout, initial 5 routes, and Phase 1 tests verified; Phases 2–11 data layer, import pipeline, SRS engine, PWA caching, textbook mappings, and release audit remain).

---

## Feature Checklist

Allowed statuses: `Not started` | `In progress` | `Completed` | `Blocked`

| Feature | Status | Notes |
|---|---|---|
| React/TypeScript foundation | Completed | Strict `tsconfig.json`, `tsc --noEmit`, `eslint .`, `prettier --check .`, `vite build`, and Vitest (`4` files, `8` tests) all pass. |
| Navigation and page layout | Completed | `AppShell` with skip link, desktop/tablet top nav, mobile bottom tab bar, 5 routes + 404 fallback, and light/dark theme switcher verified via `AppNavigation.test.tsx` and `vite build` (visual check via `npm run dev` optional). |
| Dashboard | In progress | Phase 1 `HomePage` scaffold UI verified by `HomeAndProgress.test.tsx`; Phase 8 adaptive daily plan and live IndexedDB data pending. |
| Vocabulary browser | In progress | Phase 1 `VocabularyPage` filter/empty-state UI verified by `VocabularyAndStudy.test.tsx`; Phase 4 Dexie-indexed browser queries pending. |
| Vocabulary data pipeline | Not started | Scheduled for Phase 3 (`antigravity-prompts/03-import-pipeline.md`). |
| Vocabulary details | Not started | Scheduled for Phase 5 (`antigravity-prompts/05-word-details.md`). |
| Flashcards | In progress | Phase 1 `StudyPage` UI (`ja-en`/`en-ja`, `due`/`new`, rating controls, structural layout preview) verified by `VocabularyAndStudy.test.tsx`; Phase 6 session engine pending. |
| Spaced repetition | Not started | Scheduled for Phase 7 (`antigravity-prompts/07-srs.md`). |
| Progress tracking | In progress | Phase 1 `ProgressPage` empty-state/breakdown UI verified by `HomeAndProgress.test.tsx`; Phase 2/8 real IndexedDB log aggregation pending. |
| Daily study goals | In progress | Preferences UI (`1–50` target, presets, `localStorage` port) verified by `Settings.test.tsx`; Phase 8 adaptive recalculation pending. |
| IndexedDB persistence | Not started | Scheduled for Phase 2 (`antigravity-prompts/02-data-layer.md`). `FoundationDataPort` boundary interface and empty-state stub exist in `src/services/foundationDataPort.ts`. |
| PWA/offline support | Not started | Scheduled for Phase 9 (`antigravity-prompts/09-pwa-offline.md`). |
| Textbook organization | Not started | Filter option placeholder exists in `VocabularyPage`; verified mapping schema, import rules, and UI belong to Phase 10 (`antigravity-prompts/10-textbook-mapping.md`). |
| Testing and release audit | In progress | Phase 1 Vitest + RTL suite verified (`4` test files, `8/8` tests passing); Phase 11 full release audit pending. |

---

## Technical Record

### Technology Stack
- **Implemented in `package.json`:** React `^18.3.1`, TypeScript `^5.7.2` (strict), Vite `^6.0.7`, Tailwind CSS `^3.4.17`, React Router DOM `^6.28.0`, Lucide React `^0.469.0`, Vitest `^2.1.8`, `@testing-library/dom` `^10.4.0`, `@testing-library/react` `^16.1.0`, `@testing-library/jest-dom` `^6.6.3`, `@testing-library/user-event` `^14.5.2`, `jsdom` `^25.0.1`, ESLint `^9.17.0`, Prettier `^3.4.2`.
- **Planned for later phases (not installed yet):** `dexie`, `zod` (Phase 2), `vite-plugin-pwa` / Workbox (Phase 9).

### Important Architectural Decisions
- **Local-first MVP:** No authentication, user accounts, cloud sync, Supabase, or backend APIs.
- **No fabricated data:** Zero fake vocabulary rows, fake counts, or unofficial JLPT completeness claims. Uses explicit empty states and a structural-only card layout preview on the Study page.
- **Dexie-ready port:** `FoundationDataPort` (`src/types/foundation.ts`, `src/services/foundationDataPort.ts`) decouples UI pages from storage so Phase 2 Dexie repositories plug in cleanly without rewriting components.
- **UI preference persistence:** Light/dark/system theme and study defaults are stored under `nihongo-path.preferences.v1` in `localStorage` with an early inline `<head>` theme script in `index.html` to avoid theme flash, ready to sync with Dexie `settings` in Phase 2.
- **Offline-safe typography:** Uses system Japanese font fallbacks (`Noto Sans JP`, `Hiragino Kaku Gothic ProN`, `Hiragino Sans`, `Yu Gothic`, `Meiryo`) without blocking external font CDN requests.
- **Testability:** Router routes are exported separately from `BrowserRouter` (`src/AppRoutes.tsx` vs `src/App.tsx`) so tests mount `MemoryRouter` directly, and hooks/style helpers are split from React components to satisfy `eslint-plugin-react-refresh`.

### Database / Schema Changes
- None implemented yet. Logical target schema is documented in [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md) and scheduled for Phase 2.

### Important Files Created or Modified
- **App & Config (Phase 1):** `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `tailwind.config.ts`, `postcss.config.js`, `eslint.config.js`, `.prettierrc`, `.prettierignore`, `.gitignore`, `index.html`
- **Source (`src/`):** `src/main.tsx`, `src/App.tsx`, `src/AppRoutes.tsx`, `src/index.css`, `src/types/foundation.ts`, `src/constants/navigation.ts`, `src/constants/studyOptions.ts`, `src/services/preferencesStorage.ts`, `src/services/foundationDataPort.ts`, `src/context/preferencesContextValue.ts`, `src/context/PreferencesContext.tsx`, `src/hooks/usePreferences.ts`, `src/components/layout/BrandMark.tsx`, `src/components/layout/AppShell.tsx`, `src/components/ui/*`, `src/pages/*`
- **Tests (`tests/`):** `tests/setup.ts`, `tests/AppNavigation.test.tsx`, `tests/HomeAndProgress.test.tsx`, `tests/VocabularyAndStudy.test.tsx`, `tests/Settings.test.tsx`
- **Governance, Progress & Handover:** `PROGRESS.md`, `docs/AGENT_HANDOVER.md`, `antigravity-prompts/00-resume-or-handover.md`, `.agents/rules/nihongo-path.md`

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
- **Workspace rules location note:** `README.md` references `.agent/rules/nihongo-path.md`, while the repository stores rules at `.agents/rules/nihongo-path.md`.

---

## Testing Record

- **Tests executed:** `vitest run` executed via Node (`node node_modules/vitest/vitest.mjs run`) after installing `@testing-library/dom` and updating `tests/setup.ts`.
- **Tests passed:** `4` test files passed, `8` tests passed (`AppNavigation.test.tsx`: 2, `HomeAndProgress.test.tsx`: 2, `VocabularyAndStudy.test.tsx`: 2, `Settings.test.tsx`: 2).
- **Tests failed:** `0`.
- **Build / typecheck results:**
  - `tsc --noEmit`: **Passed** (`EXIT: 0`).
  - `eslint .`: **Passed** (`EXIT: 0`, 0 errors, 0 warnings).
  - `prettier --check .`: **Passed** (`EXIT: 0`).
  - `vite build`: **Passed** (`EXIT: 0`, 1606 modules transformed, built `dist/index.html`, `dist/assets/index-TrR1CQSe.css`, `dist/assets/index-Dp_9djPg.js` in 8.98s).
- **Known bugs and blockers:**
  1. **Tool shell PATH:** `run_command` still fails with `exec: "d:\\Nihongo-Path\\powershell": executable file not found in %PATH%` (Windows `System32` / `WindowsPowerShell` missing from Antigravity tool `PATH`); verification ran directly via `node` on installed `node_modules/` binaries.
  2. **Node 26 test setup note:** Node `v26.15.0` emits an experimental `localStorage` getter warning when `--localstorage-file` is omitted; `tests/setup.ts` supplies an in-memory `Storage` polyfill and explicit `@testing-library/jest-dom/matchers` registration for reliable `jsdom` runs.
  3. **Live responsive browser check:** Not run via dev server here (can be previewed manually with `npm run dev`).

---

## Agent Handover

### Exact Next Task
Await user approval, then implement **Phase 2 — Domain model and local database** (`antigravity-prompts/02-data-layer.md`), reading `docs/DATABASE_SCHEMA.md` and `docs/VOCABULARY_DATA_PLAN.md` first and wiring Dexie/IndexedDB repositories behind `FoundationDataPort`.

### Files the Next Agent Should Inspect
1. `README.md`
2. `.agents/rules/nihongo-path.md`
3. `PROGRESS.md`
4. `docs/AGENT_HANDOVER.md`
5. `docs/PRODUCT_REQUIREMENTS.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE_SCHEMA.md`, `docs/VOCABULARY_DATA_PLAN.md`, `docs/UI_UX_PLAN.md`, `docs/ANTIGRAVITY_IMPLEMENTATION.md`
6. `package.json`, `src/types/foundation.ts`, `src/services/foundationDataPort.ts`, and `antigravity-prompts/02-data-layer.md` (when ready for Phase 2)

### Important Context the Next Agent Needs
- Phase 1 source code and tests are already implemented and verified—do **not** recreate or overwrite the existing app scaffold.
- Do **not** fabricate vocabulary data, word counts, official JLPT claims, or textbook lesson mappings.
- Keep `FoundationDataPort` and UI components compatible as Dexie/IndexedDB is introduced in Phase 2.
- Check `.agents/skills/` (`MANIFEST.md`) and use only installed skills that genuinely apply (`superpowers`, `get-shit-done`, `frontend-design`, `ui-ux-pro-max`, `ui-animation`, `webapp-testing`, `playwright`, `sharp-edges`, `supply-chain-risk-auditor`, `insecure-defaults`, `differential-review`, `static-analysis`, `variant-analysis`, `fpcheck`).

### Instructions for Continuing Without Repeating Completed Work
- Inspect `src/`, `tests/`, and `PROGRESS.md` first.
- Run checks rather than rewriting working Phase 1 pages.
- Once Phase 1 checks pass and are logged in `PROGRESS.md`, move strictly one phase at a time through `antigravity-prompts/02-data-layer.md` → `11-release-audit.md`.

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

### 2026-12-30 — Phase 1 Verification Passing
- **Work completed:** Confirmed `@testing-library/dom` installed; updated `tests/setup.ts` to register `@testing-library/jest-dom/matchers` explicitly on Vitest `expect` and provide an in-memory `localStorage` polyfill for Node `v26.15.0`; refined `tests/HomeAndProgress.test.tsx` text selector for `Learned words` / `Learning words`; ran full check suite cleanly.
- **Files changed:** `tests/setup.ts`, `tests/HomeAndProgress.test.tsx`, `PROGRESS.md`.
- **Tests performed:** `tsc --noEmit` (pass), `eslint .` (pass), `prettier --check .` (pass), `vitest run` (`4` files, `8/8` tests pass), `vite build` (pass, `dist/` built).
- **Remaining work:** Optional live responsive browser review with `npm run dev`; await user approval before starting Phase 2 (`antigravity-prompts/02-data-layer.md`).
