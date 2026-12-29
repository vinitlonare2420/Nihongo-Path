---
name: playwright
description: Uses Playwright browser automation to verify web pages, navigation, forms, and interactive controls.
---

# Playwright

**Category:** Vibe Coding  
**Reference from the supplied guide:** playwright.dev

## Example prompt
> Open the local catalogue, pick two dummy products, confirm the total and the remove button work.

## Workflow
1. Confirm the target is a local app or a site the user is authorized to test.
2. Check whether Playwright and browser binaries are already configured; reuse the project's setup.
3. Write deterministic tests with stable selectors (prefer roles and accessible labels).
4. Exercise the requested journey, including assertions for visible state and calculated values.
5. Test one meaningful negative/edge case and check for browser console errors.
6. Save or report test results and explain any environment limitations.
## Guardrails
Use dummy data. Do not submit purchases, messages, or irreversible actions on live services.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
