# DB-002 — PostgreSQL 18 Docker volume mount directory incompatibility

## Error message
```text
Error: in 18+, these Docker images are configured to store database data in a
format which is compatible with "pg_ctlcluster".

Counter to that, there appears to be PostgreSQL data in:
  /var/lib/postgresql/data (unused mount/volume)
```

## Context
- Module/file: `docker-compose.yml`
- Environment: Local Docker Compose development environment
- Runtime/tool versions: `postgres:18-alpine3.23`
- Intended action: Mount persistent Docker volume for PostgreSQL 18+.

## Relevant code or configuration
```yaml
# Legacy, incompatible PostgreSQL 18+ mount target
- pgdata:/var/lib/postgresql/data

# Correct PostgreSQL 18+ mount target (used in despatchServer/docker-compose.yml)
- pgdata:/var/lib/postgresql
```

## Root cause
PostgreSQL 18 Docker images use versioned data directories under `/var/lib/postgresql`. Mounting the named volume at the legacy `/var/lib/postgresql/data` location causes the image entrypoint to reject the layout before the health check can succeed.

## Solution
Mount the named volume at `/var/lib/postgresql` instead of `/var/lib/postgresql/data` (already configured as `pgdata:/var/lib/postgresql` in `docker-compose.yml`).

## Prevention
With `postgres:18+`, always mount persistent data at `/var/lib/postgresql`, not `/var/lib/postgresql/data`. Never remove a database volume (`npm run docker:reset` / `docker compose down -v`) without explicit developer authorization.

## Agent instruction
Preserve existing named volumes (`pgdata`). Never revert the `db` volume mount path in `docker-compose.yml` to `/var/lib/postgresql/data`.
