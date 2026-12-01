# Database and Drizzle Standards

## Source of Truth

- Define all PostgreSQL tables, columns, enums, foreign keys, and relations in `src/models/*.js`.
- Register every schema module in `src/db.js` so `db.query.*` relational queries remain available.
- `drizzle.config.js` reads `./src/models/*.js` and outputs SQL migrations to `./drizzle`.
- Do not hand-edit generated migration files under `drizzle/` unless the owner explicitly approves a corrective migration workflow.
- Review generated SQL before applying it.

## Data Integrity

- Use UUID primary keys (`defaultRandom().primaryKey()`), foreign keys, `NOT NULL`, `UNIQUE`, and `pgEnum` types where business rules require them.
- Enforce critical state transitions atomically in SQL `WHERE` clauses (e.g., checking `deliveryStatus = "Pending"` when accepting a delivery) to prevent race conditions.
- Store timestamps consistently (`created_at`, `updated_at` with `defaultNow()`).
- Choose foreign key deletion behavior deliberately; avoid casual `CASCADE` on historical delivery or pricing records.

## PostgreSQL Connection & SSL Rules

- Both `src/db.js` and `drizzle.config.js` normalize `sslmode` (`prefer`, `require`, `verify-ca` → `verify-full`) to stay compatible with `pg` v8.23+ without silent TLS aborts. Preserve this handling when modifying DB connection setup.
- Local Docker PostgreSQL runs without SSL (`?sslmode=disable` or no `sslmode`), while hosted PostgreSQL (e.g., Neon) uses `?sslmode=verify-full` / `require`.
- Never log, commit, or expose `DATABASE_URL` or `DB_CONNECTION_URI`.

## Migrations & Environment Safety

- Generate migrations with `npm run db:generate` after reviewing schema changes.
- Apply migrations with `npm run db:migrate`. Never use `npm run db:push` as a substitute for version-controlled migrations in shared or production environments.
- Keep local Docker PostgreSQL (`despatch_db`), test databases, and production databases strictly separate.
- Never run destructive SQL, resets, seeds, or migrations against production without explicit owner approval.
