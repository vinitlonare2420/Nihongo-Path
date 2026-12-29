---
name: get-shit-done
description: Turns a product idea into a spec-first, phased implementation plan with verifiable checkpoints.
---

# Get Shit Done

**Category:** Vibe Coding  
**Reference from the supplied guide:** github.com/gsd-build/get-shit-done

## Example prompt
> Turn this shop catalogue idea into a spec, order the phases, and write how to check each phase.

## Workflow
1. Read the project and any supplied brief. Separate confirmed requirements from assumptions.
2. Produce a concise product specification: users, problem, core flows, constraints, non-goals, and acceptance criteria.
3. Break delivery into ordered phases that each produce a working increment.
4. For every phase, list files/components likely involved, dependencies, risks, and explicit verification steps.
5. Identify the smallest useful first milestone; do not start implementation until the user approves the plan unless asked to proceed.
6. Track completed, blocked, and unverified work accurately.
## Guardrails
Do not invent business requirements, integrations, pricing, or deadlines. Keep scope controlled and make each phase independently testable.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
