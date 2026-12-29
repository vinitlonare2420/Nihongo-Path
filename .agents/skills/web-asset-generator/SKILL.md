---
name: web-asset-generator
description: Generates web assets such as favicons and social/link-preview images from supplied brand assets.
---

# Web Asset Generator

**Category:** UI Design  
**Reference from the supplied guide:** github.com/alonw0

## Example prompt
> Use the attached logo to make a favicon and a link-preview image. Show the output sizes.

## Workflow
1. Inspect the supplied logo and confirm permitted usage, brand colors, and required output formats.
2. Preserve logo proportions and clear space; create simplified variants only when needed for small sizes.
3. Prepare favicon/app-icon variants and social preview artwork at platform-appropriate dimensions.
4. Keep text within safe areas and ensure the asset remains legible when cropped.
5. Export in suitable formats (for example SVG/PNG/ICO where supported) and list exact dimensions.
6. Verify files exist and render correctly before reporting completion.
## Guardrails
Do not redraw or alter a trademark beyond the user's request. Do not claim exports were created unless they exist.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
