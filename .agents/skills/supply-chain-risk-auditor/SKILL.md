---
name: supply-chain-risk-auditor
description: Audits dependency changes and lockfiles for known advisories, suspicious version changes, and supply-chain risk.
---

# Supply Chain Risk Auditor

**Category:** Security  
**Reference from the supplied guide:** github.com/trailofbits/skills

## Example prompt
> Summarise the new dependencies in this lockfile diff. Order findings by advisories and version changes.

## Workflow
1. Inspect manifest and lockfile diffs; identify added, removed, and upgraded direct/transitive dependencies.
2. Record package ecosystem, exact version, source/registry, integrity metadata, and maintainer/repository changes when available.
3. Check trusted advisory databases or project-provided audit output; cite the source and date when using external data.
4. Assess typosquatting signals, unexpected install scripts, abandoned packages, dependency confusion, and license concerns where evidence exists.
5. Rank actionable findings and recommend pinned versions, updates, removals, or mitigations.
6. Run the existing package audit command only when safe and available; report exact results.
## Guardrails
Do not install or execute an untrusted package during analysis. Do not label a package malicious without evidence.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
