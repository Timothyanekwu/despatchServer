# Backend Standards

- **Runtime & Module System:** Node.js (v22+) using native ECMAScript Modules (`"type": "module"` in `package.json`). Always include `.js` extensions on relative imports.
- **Layering:** Follow the project's layered structure:
  - `src/routes/` — Express router definitions and route-level auth middleware.
  - `src/controllers/` — HTTP request parsing, Zod validation, status codes, and response formatting.
  - `src/services/` — Business rules, ownership checks, state transitions, and Drizzle queries.
  - `src/validators/` — Zod v4 request/query schemas.
  - `src/models/` — Drizzle ORM PostgreSQL tables, enums, and relations.
  - `src/utils/` — Shared utilities (`AppError`, `distance.js`, `geocode.js`).
- **Validation:** Validate `req.body`, `req.params`, and `req.query` at the API boundary using `safeParse` with Zod schemas. Return `400` with `{ success: false, message: "Validation Failed", error: ... }`.
- **Error Handling:**
  - Throw `AppError` (`src/utils/customError.js`) from services with precise HTTP status codes (`400`, `401`, `403`, `404`, `409`, etc.).
  - Never leave rejected promises unhandled; catch errors in controllers and return consistent JSON envelopes.
  - Never expose stack traces or internal database/provider secrets in production responses.
- **Response Consistency:** Follow `.agents/docs/api-conventions.md` (`{ success: true, message, data }` for success; `{ success: false, message, error }` for errors).
- **Database Access:** Use Drizzle ORM (`src/db.js`) in services; avoid scattered raw SQL unless Drizzle cannot express the query cleanly.
- **Simplicity:** Reuse existing helpers (`AppError`, `calculateDistance`, `getDistanceBracket`, `geocodeAddress`) rather than duplicating logic or adding premature abstractions.
