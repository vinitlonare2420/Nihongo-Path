---
name: fpcheck
description: Triages security findings into actionable bugs, findings needing evidence, or false alarms.
---

# Fpcheck

**Category:** Security  
**Reference from the supplied guide:** github.com/trailofbits/skills

## Example prompt
> Read this finding and code snippet. Sort it into fix now, needs evidence, or false alarm. Quote the evidence.

## Workflow
1. Read the finding, rule rationale, source snippet, and relevant callers/callees.
2. Trace whether untrusted input can reach the reported operation and whether mitigations exist.
3. Classify exactly one of: fix now, needs evidence, or false alarm.
4. Quote or point to concrete code evidence supporting the classification.
5. For 'needs evidence', list the specific missing facts or runtime checks required.
6. Suggest a minimal fix and regression test when applicable.
## Guardrails
Do not dismiss a finding solely because exploitability is not immediately obvious.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
