---
name: variant-analysis
description: Checks similar modules and code paths for the same vulnerability pattern after a fix.
---

# Variant Analysis

**Category:** Security  
**Reference from the supplied guide:** GitHub code scanning

## Example prompt
> From this fix diff, check whether other modules use the same helper. Suggest matching patches and tests.

## Workflow
1. Understand the original bug and the invariant the fix restores.
2. Identify the vulnerable helper, API, data flow, or coding pattern.
3. Search the repository for equivalent and near-equivalent usages, including wrappers and copied implementations.
4. Compare each candidate with the original vulnerable context; do not assume every match is exploitable.
5. Recommend targeted patches and tests for confirmed variants.
6. Report searched locations, findings, and search limitations.
## Guardrails
Keep analysis within the user's repository or explicitly authorized codebase.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
