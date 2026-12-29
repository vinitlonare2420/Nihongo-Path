# Prompt 11 — Release audit

Perform a release-readiness review of Nihongo Path.

Check:
- Type safety, lint, tests and build.
- Search correctness across Japanese forms/readings/English.
- SRS edge cases and date handling.
- IndexedDB migrations and backup/export safety.
- Offline behavior.
- Mobile and keyboard accessibility.
- Data provenance, license compliance and textbook mapping verification.
- No fake vocabulary or unsupported official JLPT completeness claims.
- No accidental cloud/auth dependency in MVP.

Fix issues that are clearly in scope. Produce a concise release checklist and list remaining risks. Do not claim the vocabulary collection is comprehensive until real data has been imported, reviewed and measured.
