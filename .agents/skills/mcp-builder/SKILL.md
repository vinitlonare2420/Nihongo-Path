---
name: mcp-builder
description: Designs and implements Model Context Protocol servers and tools that expose APIs or data to an agent.
---

# Mcp Builder

**Category:** Vibe Coding  
**Reference from the supplied guide:** github.com/anthropics/skills

## Example prompt
> Design one read-only tool that fetches stock from dummy data. Define its inputs and outputs.

## Workflow
1. Clarify the API/data source, authentication model, trust boundary, and whether each operation is read-only or mutating.
2. Design the smallest useful MCP server and tools with clear names, descriptions, typed inputs, and structured outputs.
3. Validate inputs and handle timeouts, pagination, rate limits, and upstream errors.
4. Keep secrets in environment variables or a secret manager; never hard-code or log them.
5. Default to read-only access. Require explicit confirmation for consequential write operations.
6. Provide setup instructions, example calls, and tests using mock data.
## Guardrails
Do not expose arbitrary filesystem, shell, or network access. Do not claim an API is available unless verified.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
