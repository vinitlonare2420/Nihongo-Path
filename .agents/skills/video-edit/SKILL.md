---
name: video-edit
description: Edits local video by trimming, resizing, overlaying a logo, and compressing with FFmpeg/ffprobe.
---

# Video Edit

**Category:** Video Editing  
**Reference from the supplied guide:** github.com/calesthio/OpenMontage

## Example prompt
> Make a vertical copy of the sample clip, add my logo, then check duration and file size.

## Prerequisites
Requires FFmpeg and ffprobe. Check that both are installed before editing.
## Workflow
1. Inspect source video and logo dimensions, duration, codecs, and orientation.
2. Confirm target aspect ratio, crop strategy, logo position, output codec, and quality target.
3. Create a new output file; preserve the original unchanged.
4. Apply crop/scale/pad and logo overlay while preserving aspect ratio and audio sync.
5. Verify output duration, dimensions, codec, file size, and playback.
6. Report the exact output path and any quality trade-offs.
## Guardrails
Do not overwrite or delete source media. Ask before uploading or sharing the finished video.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
