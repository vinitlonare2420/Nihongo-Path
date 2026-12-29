---
name: sharp-edges
description: Finds APIs, configuration options, and interfaces that are easy to misuse or misunderstand.
---

# Sharp Edges

**Category:** Security  
**Reference from the supplied guide:** github.com/trailofbits/skills

## Example prompt
> Read this app config. Show settings that are easy to misread and suggest clearer names or defaults.

## Workflow
1. Inspect the relevant API/configuration and its call sites.
2. Identify ambiguous names, surprising defaults, unsafe combinations, implicit behavior, and foot-guns.
3. Explain a realistic misuse scenario for each issue and the consequence.
4. Recommend safer names, types, validation, explicit options, or secure defaults.
5. Prioritize issues by likelihood and impact; suggest tests or lint rules to prevent recurrence.
## Guardrails
Distinguish observed behavior from inferred risk. Do not change public interfaces without considering compatibility.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
