---
name: differential-review
description: Reviews code diffs for security-sensitive changes, regressions, and missing test coverage.
---

# Differential Review

**Category:** Security  
**Reference from the supplied guide:** github.com/trailofbits/skills

## Example prompt
> Review this diff. Flag permission changes and the parts that need extra tests before merge.

## Workflow
1. Establish the base and changed revisions; inspect the complete diff and relevant surrounding code.
2. Trace changes to authentication, authorization, validation, serialization, secrets, network access, and data handling.
3. Identify behavior changes, permission broadening, trust-boundary changes, and regression risks.
4. Check whether tests cover new behavior and security-sensitive edge cases.
5. Report findings first, ordered by severity, with file/line references and concrete remediation.
6. If no issues are found, state the scope reviewed and important limitations.
## Guardrails
Do not infer safety from a small diff. Do not modify code during a review unless asked.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
