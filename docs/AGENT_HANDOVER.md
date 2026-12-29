# Agent Handover Guide — Nihongo Path

This guide enables any AI coding agent (**Google Antigravity**, **Claude Code**, **OpenAI Codex**, **Cursor**, **Gemini CLI**, or others) to pick up **Nihongo Path** seamlessly without access to prior conversation history.

---

## Mandatory Handover Procedure

Before modifying any code, follow these steps in order:

1. **Read [`README.md`](../README.md)** to understand the build pack layout and product overview.
2. **Read the persistent project rules** at [`.agents/rules/nihongo-path.md`](../.agents/rules/nihongo-path.md) *(note: some docs refer to `.agent/rules/nihongo-path.md`, while the workspace file is stored under `.agents/rules/nihongo-path.md`)*.
3. **Read [`PROGRESS.md`](../PROGRESS.md)** to see actual verified progress, blockers, technical decisions, and change history.
4. **Read this document (`docs/AGENT_HANDOVER.md`)** and the architecture/requirements docs in `docs/` (`PRODUCT_REQUIREMENTS.md`, `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `VOCABULARY_DATA_PLAN.md`, `UI_UX_PLAN.md`, `ANTIGRAVITY_IMPLEMENTATION.md`).
5. **Inspect the existing codebase** (`package.json`, `src/`, `tests/`, `data/`) before making any edits. **Do not restart, recreate, or overwrite working features.**
6. **Verify the current project state** by checking whether `node_modules/` exists and running:
   - `npm install` (only if `node_modules/` is missing or `package.json` changed)
   - `npm run typecheck`
   - `npm run lint`
   - `npm run test`
   - `npm run build`
7. **Continue the exact next pending task** identified in `PROGRESS.md` (following `antigravity-prompts/` one phase at a time).
8. **Update [`PROGRESS.md`](../PROGRESS.md)** after completing work, encountering a blocker, changing architecture/schemas, or preparing to hand off.

---

## Non-Negotiable Project Guardrails

- **Local-first MVP only:** Do not add authentication, user accounts, cloud sync, Supabase, or paid APIs unless explicitly requested.
- **No fabricated data:** Never invent Japanese vocabulary entries, readings, meanings, examples, audio, source URLs, word counts, or textbook lesson mappings (`Genki`, `Minna no Nihongo`).
- **Accurate JLPT wording:** Never claim JLPT publishes an official exhaustive N5 or N4 vocabulary list. Use the curated-collection framing from `docs/VOCABULARY_DATA_PLAN.md`.
- **Provenance separation:** Keep lexemes, written forms, readings, senses, source-specific level assignments, textbook mappings, and examples as separate concepts (`docs/DATABASE_SCHEMA.md`).
- **Strict verification honesty:** Never mark a feature `Completed` in `PROGRESS.md` unless it is both implemented and verified by real command/test output. Report blocked or unrun checks explicitly.
- **Preserve architecture:** Reuse existing interfaces (such as `FoundationDataPort`, `PreferencesProvider`, and `src/components/ui/*`) rather than duplicating state or UI primitives.

---

## Using Skills Across Tools

- **In Antigravity:** Inspect `MANIFEST.md` and `.agents/skills/*/SKILL.md` (plus environment skills) before implementing. Read relevant `SKILL.md` files and record which skills were discovered, used, or unavailable at the end of each phase.
- **In other tools (Claude Code, Codex, Cursor, Gemini CLI):** Apply the equivalent workflow discipline—plan small increments, enforce strict TypeScript, check accessibility and reduced motion, verify with tests/linters/builds, and never invent or claim unavailable skills.

---

## Before Ending Your Session

Always complete this checklist before stopping:

1. Run `npm run typecheck`, `npm run lint`, `npm run test`, and `npm run build` (and record exact results—never fake passes).
2. Update `PROGRESS.md` (Feature checklist, Technical record, Testing record, Agent handover, Change history).
3. Ensure no fabricated vocabulary or stray temporary files were committed into `src/`, `data/`, or `tests/`.
4. State clearly in your final summary what is verified, what remains, any blockers, and the exact next task.
