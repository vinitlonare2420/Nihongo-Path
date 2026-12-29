---
name: slack-gif-creator
description: Creates short, lightweight, looping GIFs suitable for Slack and similar chat tools.
---

# Slack Gif Creator

**Category:** Video Editing  
**Reference from the supplied guide:** github.com/anthropics/skills

## Example prompt
> Make a three-second GIF from these three product shots. Check the loop and whether text stays readable.

## Workflow
1. Confirm source images/video, intended message, loop duration, dimensions, and file-size constraints.
2. Create a simple sequence with consistent framing and readable text.
3. Optimize frame rate, palette, dimensions, and dithering to balance quality and file size.
4. Make the loop seamless when appropriate and avoid abrupt visual jumps.
5. Inspect the GIF at actual display size and verify duration, dimensions, and file size.
6. Provide the output and note any quality compromises.
## Guardrails
Use only supplied or licensed assets. Do not add confidential information to a shareable GIF.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
