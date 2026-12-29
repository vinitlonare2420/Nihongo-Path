---
name: ui-animation
description: Designs and reviews interface motion, transitions, and gesture responses with accessibility in mind.
---

# Ui Animation

**Category:** UI Design  
**Reference from the supplied guide:** github.com/mblode/agent-skills

## Example prompt
> Suggest a transition for opening and closing the cart, with a reduced-motion option.

## Workflow
1. Identify the user action, elements that move, state transitions, and platform constraints.
2. Choose motion that communicates cause and effect; specify duration, easing, distance, and sequencing.
3. Keep motion subtle and avoid blocking interaction.
4. Respect prefers-reduced-motion and provide a non-animated equivalent.
5. Avoid animating layout-heavy properties when transform/opacity can achieve the same result.
6. Verify behavior on lower-powered devices and at narrow viewports.
## Guardrails
Do not add motion solely for decoration when it harms clarity, performance, or accessibility.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
