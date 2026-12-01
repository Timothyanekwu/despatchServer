# Docker Standards

## 1. Purpose

Docker provides a repeatable local development environment for the Despatch backend and PostgreSQL database without requiring local PostgreSQL installation.

## 2. Approved Images

| Image | Service | Purpose |
|-------|---------|---------|
| `node:22-alpine` | `server` | Backend Node.js 22 runtime (`Dockerfile`) |
| `postgres:18-alpine3.23` | `db` | Local PostgreSQL 18 database (`docker-compose.yml`) |

- Do not switch to `latest` or introduce extra services (Redis, Nginx, etc.) without a concrete, approved requirement.
- If a native Node.js dependency (e.g., `bcrypt`) fails on Alpine (`musl`), diagnose the build toolchain issue before changing the base image.

## 3. Dockerfile & Compose Conventions

- `Dockerfile` uses a two-stage build (`builder` with `npm ci --omit=dev` -> runtime `node:22-alpine`) exposing port `5000` and running `node server.js`.
- `docker-compose.yml` mounts `.` into `/app` for hot reloading via `node --watch server.js` and isolates `/app/node_modules` with an anonymous volume.
- PostgreSQL (`db`) uses a `pg_isready` health check (`condition: service_healthy`), maps host port `5433:5432` to avoid host PostgreSQL conflicts, and mounts named volume `pgdata` at `/var/lib/postgresql` (required by PostgreSQL 18+; see `.agents/context/errors/DB-002-postgres18-docker-volume-mount-path.md`).
- Container-to-container DB communication uses the `db` service hostname (`postgresql://...@db:5432/despatch_db`), never `localhost`.

## 4. Security

- Maintain `.dockerignore` excluding `node_modules`, `.git`, `.env`, `.env.docker`, `*.log`, and non-runtime docs.
- Never copy `.env` or `.env.docker` into images or place real secrets in `Dockerfile` `ARG`/`ENV` instructions.
- Never run `npm run docker:reset` (`docker compose down -v`) without explicit developer authorization, as it deletes the `pgdata` volume.

## 5. Verification

After modifying `Dockerfile`, `docker-compose.yml`, or `.dockerignore`:

1. Validate config with `docker compose config --quiet`.
2. Build and start with `npm run docker:up` (or `docker compose up --build -d`).
3. Check container health (`docker compose ps`) and logs (`docker compose logs`).
4. Verify API root (`GET http://localhost:5000/api/v1`) and database connectivity.
5. Report all checks performed and any checks skipped (with reason).
