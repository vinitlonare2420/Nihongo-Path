---
name: ffmpeg
description: Trims, resizes, converts, and exports local media using FFmpeg and verifies the result.
---

# Ffmpeg

**Category:** Video Editing  
**Reference from the supplied guide:** github.com/kajisho5/ffmpeg-skill

## Example prompt
> Cut 02:00 to 02:08 from the sample clip. Save it as a new file and report its duration.

## Prerequisites
Requires FFmpeg installed and accessible on PATH. Check availability before running commands.
## Workflow
1. Inspect the input file, streams, codecs, duration, dimensions, and audio tracks with ffprobe.
2. Confirm the requested time range, output format, dimensions, and whether stream-copy or re-encoding is appropriate.
3. Never overwrite the source; write to a new output path.
4. Use explicit quoting for paths and preserve audio/video synchronization.
5. Verify the output with ffprobe and, when useful, inspect a short playback sample.
6. Report command, output path, duration, dimensions, and any quality trade-offs.
## Guardrails
Do not delete source media. Ask before overwriting any existing output.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
