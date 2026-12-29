---
name: superpowers
description: Plans, tests and fixes code changes using a deliberate engineering workflow.
---

# Superpowers

**Category:** Vibe Coding  
**Reference from the supplied guide:** github.com/obra/superpowers

## Example prompt
> Plan the change to the booking form: define done criteria and local tests before editing.

## Workflow
1. Inspect the repository, current architecture, conventions, and relevant tests before proposing edits.
2. Restate the requested outcome as observable acceptance criteria. Identify assumptions and ask only about blockers.
3. Create a small implementation plan with files likely to change and risks.
4. Implement in small, reviewable steps. Prefer the smallest change that satisfies the criteria.
5. Add or update tests for normal behavior, edge cases, and regressions.
6. Run the relevant checks available in the project. Never claim a test passed unless it was actually run.
7. Summarize changed files, behavior, test commands/results, and any remaining risks.
## Guardrails
Do not overwrite unrelated work. Do not run destructive commands or install dependencies without explaining why and obtaining approval when needed.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
