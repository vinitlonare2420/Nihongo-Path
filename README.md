# Nihongo Path — Antigravity Build Pack

This folder is the project brief and implementation guide for building Nihongo Path **inside Google Antigravity**.

## What to do
1. Open this folder as the project/workspace in Antigravity.
2. Read `.agent/rules/nihongo-path.md`.
3. Give Antigravity the prompts in `antigravity-prompts/` one at a time, in order.
4. Review each phase and run its tests before moving to the next phase.

## Product
A local-first Japanese vocabulary web app covering a comprehensive curated collection for JLPT N5 and N4, with textbook mappings for Genki and Minna no Nihongo.

## Stack
- React + TypeScript + Vite
- Tailwind CSS
- Dexie + IndexedDB for local data and progress
- PWA/service worker for offline use
- Vitest + React Testing Library
- No authentication/backend in MVP

## Critical vocabulary note
JLPT does not publish an exhaustive official N5/N4 vocabulary list. The app must call its list a curated study collection and show provenance. Never claim an unofficial word count is official.

## Suggested Antigravity workflow
Use Agent mode to implement one phase at a time. Ask it to explain changed files, run tests, and stop for review after each phase. Do not ask it to generate the whole app in one prompt.
