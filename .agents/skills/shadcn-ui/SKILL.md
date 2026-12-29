---
name: shadcn-ui
description: Builds interfaces using existing shadcn/ui components, patterns, and project conventions.
---

# Shadcn Ui

**Category:** UI Design  
**Reference from the supplied guide:** ui.shadcn.com/docs/skills

## Example prompt
> Build the signup form with existing components. Add labels, error messages and a visible focus state.

## Workflow
1. Inspect the project to determine whether shadcn/ui is installed and which component style/configuration is in use.
2. Read the existing components and follow the project's conventions; do not duplicate components unnecessarily.
3. Compose the requested interface from existing primitives where possible.
4. Add accessible labels, descriptions, validation messages, disabled/loading states, and visible focus styles.
5. Check responsive layout and keyboard interaction.
6. Run available typecheck, lint, and tests; report missing components or prerequisites.
## Guardrails
Do not overwrite customized components or run an initializer that replaces project configuration without approval.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
