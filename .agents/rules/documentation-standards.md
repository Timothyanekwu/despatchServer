# Documentation Standards

- Keep project-wide rules in `.agents/rules/`.
- Put approved system behavior, schema, and architecture in `.agents/docs/`.
- Put feature requirements, completed feature specs, and acceptance criteria in `.agents/specs/`.
- Put durable architectural/product decisions and their rationale in `.agents/context/decisions.md`.
- Keep `.agents/context/tracker.md` current, concise, and in reverse chronological order.
- Keep API endpoint contracts synchronized in `.agents/context/apis/api-documentation.md` (and `docs/RIDER_API.md` for rider-facing integration docs).
- Put repeatable local setup guides in `.agents/manual-work/`.
- Record only significant, confirmed errors with reusable prevention guidance in `.agents/context/errors/`.
- Never include real credentials, JWT secrets, passwords, or production database connection strings in documentation.
- Distinguish confirmed facts, approved decisions, assumptions, and unresolved questions (e.g., Phase 3–5 items in `HYBRID_PRICING_ROADMAP.md`).
- Do not document proposed behavior as implemented behavior.
