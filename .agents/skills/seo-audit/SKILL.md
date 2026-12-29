---
name: seo-audit
description: Audits on-page SEO structure and prioritizes fixes based on evidence.
---

# Seo Audit

**Category:** Marketing  
**Reference from the supplied guide:** github.com/coreyhaines31

## Example prompt
> Check titles, meta descriptions, heading order and internal links on these three pages. Rank the fixes.

## Workflow
1. Inspect the supplied URLs/pages or repository-rendered HTML; state what could not be accessed.
2. Check indexability signals, title, meta description, canonical, heading hierarchy, internal links, image alt text, and structured data where relevant.
3. Separate technical errors from content opportunities.
4. Prioritize fixes by impact, confidence, and effort; cite the page and exact evidence.
5. Provide suggested changes without keyword stuffing or misleading content.
6. Recheck changed pages when possible.
## Guardrails
Do not guarantee rankings or fabricate search performance data. Do not treat every SEO tool warning as a confirmed issue.

## Completion report
When finished, report:
- What you inspected or changed.
- What commands/tools you actually ran.
- Verification results and evidence.
- Prerequisites, assumptions, and remaining limitations.
