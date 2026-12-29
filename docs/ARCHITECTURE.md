# Architecture — Nihongo Path

## Architecture decision
Local-first single-page application. No backend or authentication in MVP.

## Stack
- React + TypeScript + Vite
- Tailwind CSS
- React Router (or lightweight routing)
- Dexie for IndexedDB
- Workbox/Vite PWA plugin for service worker and app-shell caching
- Zod for import/runtime validation
- Vitest + React Testing Library

## Layers
1. UI: pages, components, accessible controls.
2. Application services: search, study session, daily planner, SRS scheduler.
3. Domain: lexeme, form, reading, sense, source, assignment, review state.
4. Persistence: Dexie repositories and schema migrations.
5. Static content: versioned, validated vocabulary seed data.
6. PWA: offline app shell and versioned dataset caching.

## Local storage
- Vocabulary catalog: IndexedDB, seeded from versioned JSON.
- Review state: IndexedDB.
- User settings: IndexedDB.
- Optional export: JSON file.

## Data update strategy
Each vocabulary dataset has a semantic version and checksum. On update, apply an idempotent upsert by stable record ID. Never overwrite user review state when vocabulary metadata changes.

## Search
Build normalized search fields for:
- Japanese written forms
- Hiragana/katakana readings
- Kanji
- English senses
- Romaji only if intentionally added later

Normalize Unicode and case-fold English. Do not destructively alter original Japanese text.

## Offline
Cache static app assets and the current vocabulary dataset. Study progress writes locally. Clearly communicate if an update requires connectivity.

## Optional future sync
Only after local MVP is stable:
- Add user account and remote sync.
- Keep local database authoritative during offline periods.
- Define conflict resolution and backup before enabling sync.
