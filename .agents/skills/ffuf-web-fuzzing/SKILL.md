---
name: ffuf-web-fuzzing
description: Plans authorized web-route and content discovery tests using ffuf or equivalent tools against owned test systems.
---

# Ffuf Web Fuzzing

**Category:** Security  
**Reference from the supplied guide:** OWASP API security

## Example prompt
> Compare the routes in this code with our OpenAPI spec. Mark gaps and routes whose permissions need a check.

## Workflow
1. Confirm written authorization and the exact in-scope host, routes, rate limits, and test window before any active fuzzing.
2. Prefer static comparison of route definitions against the OpenAPI specification first.
3. Identify undocumented routes, missing documented routes, parameter mismatches, and authentication/authorization checks to verify.
4. If active ffuf testing is explicitly authorized, use a low request rate, safe wordlists, and non-destructive methods.
5. Record command, scope, response patterns, and reproducible evidence.
6. Recommend fixes and regression tests.
## Guardrails
Never fuzz third-party or public targets without explicit authorization. Do not attempt destructive payloads, credential attacks, or denial of service.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
