---
name: remotion
description: Creates programmatic videos with React and Remotion, including compositions and rendered outputs.
---

# Remotion

**Category:** Video Editing  
**Reference from the supplied guide:** remotion.dev/docs/agents/skills

## Example prompt
> Design a 15-second vertical product demo: opener, benefit, close.

## Workflow
1. Inspect the existing Remotion project, installed version, compositions, assets, and render scripts.
2. Define frame rate, dimensions, duration, scene timing, and the narrative beat sheet.
3. Build reusable React components and deterministic animations driven by frame/time.
4. Keep typography readable on the target aspect ratio and account for safe areas.
5. Preview representative frames and render a short draft before the final output.
6. Verify output dimensions, duration, frame rate, audio, and file existence.
## Guardrails
Respect asset licenses. Do not claim a render succeeded unless the output was verified.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
