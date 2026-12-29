---
name: skill-creator
description: Creates, improves, and tests reusable Agent Skills with accurate triggers and clear SKILL.md instructions.
---

# Skill Creator

**Category:** Vibe Coding  
**Reference from the supplied guide:** github.com/anthropics/skills

## Example prompt
> Create a skill that turns a product brief into a draft FAQ. Add triggers and one simple test.

## Workflow
1. Define the repeatable task, intended users, trigger phrases, inputs, outputs, and non-goals.
2. Write a concise, specific YAML frontmatter description that helps the agent activate only for relevant requests.
3. Write actionable steps, decision points, quality checks, and safety boundaries in SKILL.md.
4. Add references, examples, or scripts only when they materially help; document prerequisites.
5. Validate the folder name, frontmatter, required description, and all referenced paths.
6. Test with one positive trigger and one unrelated prompt to reduce false activation.
## Guardrails
Never claim a skill has been tested unless you performed the test. Avoid vague descriptions such as 'helps with coding'.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
