# Agent Workflow and Collaboration

1. Inspect repository state (`git status`) and recent changes before editing.
2. Read relevant files under `.agents/rules/`, `.agents/specs/`, `.agents/docs/`, `.agents/context/decisions.md`, `.agents/context/tracker.md`, and `.agents/context/errors/`.
3. State a short plan before making multi-file, schema, or architectural changes.
4. Ask the project owner before resolving business-rule ambiguities that affect data integrity, security, pricing, or user-visible behavior.
5. Keep changes focused and preserve existing user work.
6. Run relevant verification after edits (syntax/import checks, server startup or Docker Compose validation, and manual endpoint smoke checks where applicable).
7. Update `.agents/context/tracker.md`, `.agents/context/decisions.md`, `.agents/context/apis/api-documentation.md`, and `docs/RIDER_API.md` (for rider-facing changes) when warranted.
8. Report changed files, verification performed (and anything not checked), blockers, and manual steps.

## File System and Editing Guidelines

- Inspect the existing project structure before implementing features.
- Use native file-reading and editing tools (`read_file`, `edit_file`, `write_file`) rather than PowerShell commands like `Set-Content`, `Add-Content`, or shell redirection for modifying files.
- Use terminal commands only for operations that genuinely require the terminal (git, npm scripts, migrations, Docker).
- Never assume a file or directory exists without verifying it.

## API Documentation Requirement

After implementing or modifying any API endpoint:

1. Update `.agents/context/apis/api-documentation.md` with the implemented method, path, auth, request payload, validation rules, business logic, responses, errors, database interactions, and source file references.
2. Update `docs/RIDER_API.md` whenever rider-facing endpoints or shared enums/envelopes change.
3. Ensure documentation reflects the final implemented code — never document unimplemented behavior as live.
