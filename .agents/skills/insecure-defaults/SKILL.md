---
name: insecure-defaults
description: Reviews project configuration for permissive or unsafe defaults before production.
---

# Insecure Defaults

**Category:** Security  
**Reference from the supplied guide:** github.com/trailofbits/skills

## Example prompt
> Review this project config (no secrets). Flag loose defaults and suggest tighter production settings.

## Workflow
1. Inspect configuration files while avoiding secret values; redact any secrets encountered.
2. Identify debug mode, permissive CORS, weak cookie/session settings, public storage, broad IAM, verbose errors, open ports, and unsafe TLS/auth defaults where relevant.
3. Separate development-only settings from production settings.
4. For each issue, explain exposure, impact, safer setting, and compatibility trade-off.
5. Recommend environment-specific validation and tests to prevent insecure deployment.
## Guardrails
Never print secrets. Do not apply production changes or rotate credentials without explicit approval.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
