# Despatch Infrastructure Overview

## 1. Current Stack

| Component | Technology | Notes |
|-----------|-----------|-------|
| Runtime | Node.js 22 (`node:22-alpine` in Docker) | Native ESM + `node --watch` in Docker dev |
| Framework | Express `^5.2.1` | REST API on port `5000` (default) |
| ORM | Drizzle ORM `^0.45.2` + `pg@^8.23.0` | Connection pool in `src/db.js` |
| Migrations | Drizzle Kit `^0.31.10` | Output in `./drizzle` |
| Validation | Zod `^4.1.13` | Request/query validation |
| Local DB | PostgreSQL 18 (`postgres:18-alpine3.23`) | Via `docker-compose.yml` (`db` service, host port `5433`) |
| Hosted DB | Neon PostgreSQL (optional/external) | Configured via `.env` `DATABASE_URL` |
| External APIs | OSRM & OpenStreetMap Nominatim | Free public HTTP APIs with timeouts/fallbacks |

## 2. Local Development Modes

1. **Docker Compose (`npm run docker:up`):**
   - Runs `db` (`postgres:18-alpine3.23`, volume `pgdata` mounted at `/var/lib/postgresql`, port `5433:5432`) and `server` (`Dockerfile`, port `5000:5000`, `.env.docker`, live-mounted `.` with `node --watch server.js`).
2. **Host Node + Hosted/Local DB (`npm run dev`):**
   - Runs `nodemon server.js` using `.env` (`DATABASE_URL`, `PORT`, JWT secrets).

## 3. SSL Normalization for `pg` v8.23+

Both `src/db.js` and `drizzle.config.js` rewrite `sslmode` values `prefer`, `require`, and `verify-ca` to `verify-full` to preserve strict TLS validation under `pg` v8.23+. Local Docker `.env.docker` omits `sslmode` (no SSL inside local Docker network).

## 4. Infrastructure Not Introduced Yet

- No Redis, Nginx, message queues, WebSockets, or payment gateways are configured yet (see `HYBRID_PRICING_ROADMAP.md` Phase 3+ for future event/notification hooks).
