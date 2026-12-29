---
name: video-use
description: Analyzes transcripts and video content to identify candidate moments for short clips.
---

# Video Use

**Category:** Video Editing  
**Reference from the supplied guide:** github.com/browser-use/video-use

## Example prompt
> From this transcript, pick three moments for short clips. Return start and end times.

## Workflow
1. Inspect the supplied transcript and, if available, its timestamps and video duration.
2. Identify self-contained moments with a clear hook, useful content, and a natural ending.
3. Return exact start/end times only when supported by timestamped source material; otherwise mark them approximate.
4. For each candidate, provide a short title, rationale, context needed, and any edit/caption suggestions.
5. Check that clips do not remove context in a way that changes the speaker's meaning.
6. Rank candidates by clarity and standalone value.
## Guardrails
Do not invent quotes or timestamps. Preserve the speaker's meaning and flag sensitive or private material.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
