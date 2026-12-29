# Prompt 02 — Domain model and local database

Read the database schema and vocabulary data plan.

Implement TypeScript domain types, Zod validation schemas and Dexie IndexedDB tables/migrations for lexemes, forms, readings, senses, source-specific level assignments, textbook mappings, examples, sources, review states, review logs, settings and dataset metadata.

Add repository/service functions with tests. Ensure metadata updates never overwrite review history. Add a tiny synthetic test fixture clearly marked as test-only. Do not create a fabricated real vocabulary list.

Run lint, typecheck and tests. Summarize and stop.
