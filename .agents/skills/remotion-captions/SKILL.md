---
name: remotion-captions
description: Creates timed captions and word-follow text from SRT or transcript data in Remotion.
---

# Remotion Captions

**Category:** Video Editing  
**Reference from the supplied guide:** remotion.dev/docs/captions

## Example prompt
> Use this SRT to make two-line captions. Match every line to the audio.

## Workflow
1. Inspect the supplied SRT/transcript and media duration; preserve original wording unless asked to edit.
2. Validate timestamps, ordering, overlaps, and missing intervals.
3. Design captions for the target aspect ratio with a maximum of two readable lines.
4. Synchronize each caption to the supplied timing; use word-level timing only when available or generated and checked.
5. Keep text within safe margins and provide contrast against changing backgrounds.
6. Preview early, middle, and late sections and verify subtitle timing after render.
## Guardrails
Do not invent transcript words or claim word-level synchronization without word-level timing evidence.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
