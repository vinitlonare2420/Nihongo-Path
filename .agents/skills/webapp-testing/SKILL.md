---
name: webapp-testing
description: Tests a web application's own UI and user flows, especially form validation and interactive behavior; use when validating a local web app.
---

# Webapp Testing

**Category:** Vibe Coding  
**Reference from the supplied guide:** github.com/anthropics/skills

## Example prompt
> On my local app, test the Order button and the empty-field validation message. Summarise the results.

## Workflow
1. Inspect the app's existing test setup and identify the local URL and test data.
2. Prefer existing test tooling. If Playwright is installed, use it; otherwise explain the missing prerequisite before proposing installation.
3. Test the requested flow in a controlled local or explicitly authorized test environment.
4. Cover the happy path, empty/invalid inputs, loading/error states, and relevant keyboard behavior.
5. Capture concrete evidence: steps, expected result, actual result, console/network errors when available.
6. Report pass/fail/blocked per test. Distinguish tests actually executed from suggested tests.
## Guardrails
Do not test production accounts or submit real orders/payments without explicit authorization.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
