# Prompt 07 — Spaced repetition scheduler

Implement a documented, deterministic spaced repetition scheduler. Choose a simple, explainable algorithm appropriate for an MVP (or a well-tested FSRS implementation if dependency/licensing and integration are verified). Do not claim scientifically precise retention without evidence.

Define exact behavior for Again, Hard, Good and Easy, including interval, ease/difficulty, repetitions and lapse handling. Use an injectable clock. Add thorough unit tests for first review, repeated successful reviews, lapse, due dates, timezone boundaries and invalid state recovery.

Keep review state per lexeme and log each direction separately. Run all checks and stop.
