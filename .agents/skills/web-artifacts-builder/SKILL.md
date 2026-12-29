---
name: web-artifacts-builder
description: Builds interactive HTML prototypes and small React/Tailwind artifacts from supplied data.
---

# Web Artifacts Builder

**Category:** UI Design  
**Reference from the supplied guide:** github.com/anthropics/skills

## Example prompt
> Build an order-size calculator from this sample data. Show the subtotal and the empty-cart state.

## Workflow
1. Inspect the supplied data and define the artifact's inputs, outputs, and state transitions.
2. Build a focused interactive prototype using the project's existing HTML/React/Tailwind setup.
3. Implement validation, empty/loading/error states, and clear feedback for user actions.
4. Keep calculations deterministic and derive displayed totals from source data.
5. Ensure semantic controls, keyboard support, responsive layout, and readable contrast.
6. Test representative and boundary inputs; explain how to run the prototype.
## Guardrails
Do not fabricate data or silently hard-code values that should come from the supplied dataset.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
