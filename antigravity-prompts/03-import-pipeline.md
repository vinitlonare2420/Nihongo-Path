# Prompt 03 — Import and data quality pipeline

Implement a maintainable vocabulary import pipeline based on `docs/VOCABULARY_DATA_PLAN.md`.

Requirements:
- Validate all records with Zod.
- Preserve source-specific N5/N4 assignments.
- Preserve provenance and license metadata.
- Normalize Unicode to NFC without destroying original spelling.
- Detect likely duplicates and conflicting readings/meanings for human review.
- Produce import reports: accepted, rejected, needs-review, duplicates and missing provenance.
- Make imports idempotent and versioned.
- Do not scrape copyrighted textbook content or invent textbook lesson mappings.
- Include tests for malformed records, duplicates, conflicts and repeat imports.

Use only test fixtures until real licensed source files are provided. Run all checks and stop.
