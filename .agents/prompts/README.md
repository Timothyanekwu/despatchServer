# Agent Prompt Templates

Prompts should be short task launchers, not replacements for project documentation.

Every implementation prompt should tell the agent to:
1. Read `.agents/rules/` and relevant `.agents/specs/` and `.agents/docs/`.
2. Inspect the existing implementation and `git status`.
3. Confirm scope and identify unresolved requirements (e.g., Phase 3+ roadmap items).
4. Make only the requested changes.
5. Run relevant verification (Node syntax/startup checks, `docker compose config`, migration checks, or endpoint smoke tests).
6. Update `.agents/context/tracker.md`, `.agents/context/decisions.md`, `.agents/context/apis/api-documentation.md`, and `docs/RIDER_API.md` when warranted.
7. Report changed files, checks performed, blockers, and manual actions.

Do not ask an agent to implement a whole feature from a vague one-line request.
