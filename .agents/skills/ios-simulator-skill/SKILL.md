---
name: ios-simulator-skill
description: Builds and tests iOS applications in the iOS Simulator; requires macOS and Xcode.
---

# Ios Simulator Skill

**Category:** Vibe Coding  
**Reference from the supplied guide:** github.com/conorluddy

## Example prompt
> In the ready simulator, open the catalogue and note whether the detail page renders.

## Prerequisites
This workflow requires macOS, Xcode, and an available iOS Simulator. If these are absent, explain that this skill cannot run in the current environment.
## Workflow
1. Inspect the Xcode project, schemes, deployment target, and existing build settings.
2. List available simulators and select the requested device/runtime.
3. Build the app using the existing scheme; report compiler errors precisely.
4. Launch the app in the simulator and follow the requested navigation path.
5. Check layout, navigation, accessibility basics, and relevant console output.
6. Report the simulator/runtime, build result, steps executed, and unresolved issues.
## Guardrails
Do not alter signing, provisioning, or project-wide settings without approval.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
