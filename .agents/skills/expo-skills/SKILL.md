---
name: expo-skills
description: Guides React Native and Expo app development, device testing, builds, and platform-specific UI.
---

# Expo Skills

**Category:** Vibe Coding  
**Reference from the supplied guide:** github.com/expo/skills

## Example prompt
> For this Expo app, suggest how to build the catalogue screen and how to check it on a device.

## Workflow
1. Inspect package.json, Expo SDK version, navigation, styling, and existing project conventions.
2. Check current Expo documentation for APIs that may have changed; do not assume an older SDK.
3. Propose a component structure and implement accessible, responsive React Native UI.
4. Consider Android and iOS behavior, safe areas, keyboard handling, permissions, and offline/error states.
5. Verify with the project's available lint, typecheck, tests, and Expo/device preview.
6. Explain build and device-testing steps appropriate to the installed SDK.
## Guardrails
Do not upgrade Expo or native dependencies casually; explain compatibility and migration risks first.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
