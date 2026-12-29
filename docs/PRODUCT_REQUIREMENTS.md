# Product Requirements — Nihongo Path

## Product vision
A clean, focused Japanese vocabulary web app for N5 and N4 learners. It combines a comprehensive cross-referenced vocabulary collection with textbook organization and a review system inspired by the useful learning mechanics of N5 Turbo. Do not copy its branding, source code or exact UI.

## Vocabulary coverage
- Both N5 and N4 available at launch.
- Cross-reference multiple reputable learner lists/dictionaries.
- Add textbook mappings for Genki and Minna no Nihongo, including book/edition/lesson only when verified.
- Distinguish curated recommended level from source-specific level claims.
- Provide source confidence and attribution.
- English meanings only in MVP.

## MVP features
1. Dashboard: selected level, due cards, new words, daily target and study streak.
2. Vocabulary browser: search spelling, reading, kanji and English; filter level, POS, topic, textbook and status.
3. Word details: written forms, readings, meanings, POS, usage note, examples and source attribution.
4. Flashcards: Japanese→English and English→Japanese.
5. SRS ratings: Again, Hard, Good, Easy.
6. Daily study plan: user-selected target; due cards take priority; missed days recalculate.
7. Local-first storage: IndexedDB via Dexie.
8. Offline: cached app shell and vocabulary data.
9. Theme: light/dark.
10. Import/export: vocabulary data import for maintainers; progress backup for users in a later MVP iteration.

## Later features
- Furigana toggle.
- Audio where a legally usable asset exists.
- Custom sessions by textbook, topic, POS, kana/kanji, level.
- Statistics: reviewed, known, learning, difficult, due, retention estimate and streak.
- Optional cloud sync only after local version is stable.

## Out of scope for first release
- AI tutor, social feed, leaderboard, subscriptions, login, cloud backend, grammar course.

## User stories
- As a learner, I can study N5, N4 or both.
- I can find a word using Japanese, kana, kanji or English.
- I can review in both recall directions.
- I can rate recall and get a sensible next review date.
- My progress remains available offline and after restarting the browser.
- I can identify where a word's data came from.
- I can filter vocabulary by textbook lesson when verified mappings exist.

## Acceptance criteria
- N5 and N4 are selectable on first usable release.
- Search indexes all available forms and English senses.
- Every imported record passes schema validation.
- Source-specific level tags are preserved.
- SRS scheduling is deterministic and unit-tested.
- Progress survives reload.
- Core browsing and review work offline after first load.
- No unsupported “official JLPT word count” or “100% official coverage” claim appears.
