---
name: static-analysis
description: Interprets static-analysis findings from tools such as CodeQL or Semgrep and prioritizes fixes.
---

# Static Analysis

**Category:** Security  
**Reference from the supplied guide:** GitHub code scanning

## Example prompt
> Summarise this static-analysis report. For each finding: file, impact, suggested fix.

## Workflow
1. Read the supplied report and inspect the exact source lines for each finding.
2. For every finding, record rule/CWE if supplied, file and location, data flow, reachability, and potential impact.
3. Classify as confirmed, likely, needs evidence, or likely false positive; explain the evidence.
4. Recommend a minimal fix and a regression test.
5. Prioritize by exploitability, impact, exposure, and confidence—not severity label alone.
6. Re-run the scanner or relevant tests if available and report what was actually verified.
## Guardrails
Do not suppress findings merely to make a report clean. Never invent scanner output or claim a scan ran when it did not.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
