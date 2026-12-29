# Prompt 00 — Resume or Handover (Tool-Agnostic)

Use this prompt when resuming **Nihongo Path** in a fresh session or when switching between coding agents (Google Antigravity, Claude Code, Codex, Cursor, Gemini CLI, etc.).

---

## Copy-paste prompt

> You are continuing development on **Nihongo Path**, a local-first Japanese vocabulary study web application for JLPT N5 and N4 learners. Do NOT restart, recreate, or overwrite existing working code.
>
> Before writing or editing any code:
> 1. Read `README.md`.
> 2. Read `.agents/rules/nihongo-path.md` (and `.agent/rules/nihongo-path.md` if present).
> 3. Read `PROGRESS.md`.
> 4. Read `docs/AGENT_HANDOVER.md`.
> 5. Inspect the relevant specs in `docs/` (`PRODUCT_REQUIREMENTS.md`, `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `VOCABULARY_DATA_PLAN.md`, `UI_UX_PLAN.md`, `ANTIGRAVITY_IMPLEMENTATION.md`).
> 6. Inspect the existing `package.json`, `src/`, `tests/`, and `data/` files to see what is already implemented.
> 7. If your environment supports skills (e.g. `.agents/skills/` and `MANIFEST.md`), read and apply only relevant installed skills without inventing skill names.
> 8. Run available checks (`npm run typecheck`, `npm run lint`, `npm run test`, `npm run build` — running `npm install` first only if `node_modules/` is missing) to establish actual baseline status. Report any environment blockers honestly.
>
> After inspection and baseline checks:
> - Identify the exact next pending task from `PROGRESS.md` and `antigravity-prompts/`.
> - State a concise plan and the files you expect to change before editing.
> - Implement **only that single phase or task**, preserving existing architecture, strict TypeScript, accessibility, local-first constraints, and data-licensing rules (never fabricate vocabulary, counts, official JLPT claims, or textbook mappings).
> - Re-run typecheck, lint, tests, and build after your changes.
> - Update `PROGRESS.md` (feature statuses, technical/testing records, handover notes, and change history) before finishing, and stop for review.
