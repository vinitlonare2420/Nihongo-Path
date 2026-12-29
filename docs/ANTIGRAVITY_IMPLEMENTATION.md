# Antigravity Implementation Instructions

## How to work
Open this folder in Google Antigravity. Use Agent mode. Paste one prompt at a time from `antigravity-prompts/`. Do not ask the agent to build everything at once.

## Rules for every phase
- First inspect the current workspace.
- State the plan and files to be changed.
- Implement only the requested phase.
- Run lint, typecheck and tests.
- Fix errors before declaring completion.
- Summarize changed files and commands run.
- Stop and wait for approval before the next phase.
- Never fabricate vocabulary data to make the UI look full. Use clearly labeled demo fixtures only in development.

## Recommended phases
1. Scaffold app and design system.
2. Domain types, Zod schemas and Dexie database.
3. Vocabulary import/validation pipeline with empty starter dataset.
4. Vocabulary browser, filters and search.
5. Word detail page and provenance display.
6. Flashcard session and bidirectional mode.
7. Spaced repetition scheduler with tests.
8. Daily plan and progress dashboard.
9. PWA/offline support.
10. Textbook mapping and custom study filters.
11. Accessibility, responsive QA, data quality and release checklist.

## Vocabulary ingestion is a separate workstream
Do not block application architecture on obtaining all content. Build the import pipeline and UI with a tiny, explicitly synthetic test fixture. Real vocabulary must be imported only after source and license checks.
