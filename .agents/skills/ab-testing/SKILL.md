---
name: ab-testing
description: Designs controlled A/B tests with a single hypothesis, success metric, and decision rule.
---

# Ab Testing

**Category:** Marketing  
**Reference from the supplied guide:** github.com/coreyhaines31

## Example prompt
> Set up a two-headline test with one difference. Define the success measure and when results can be judged.

## Workflow
1. State the business question and one falsifiable hypothesis.
2. Change one primary variable between control and variant; keep other conditions comparable.
3. Define primary metric, guardrail metrics, target audience, allocation, and instrumentation.
4. Estimate sample size and test duration using baseline rate and a meaningful minimum detectable effect when data exists.
5. Define stopping and decision rules before reading results; avoid repeated peeking.
6. Report outcome, uncertainty, limitations, and next action.
## Guardrails
Do not claim statistical significance without appropriate data and analysis. Do not run experiments that mislead or harm users.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
