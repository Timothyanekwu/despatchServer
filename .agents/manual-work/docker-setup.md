# Manual Work: Docker Development Setup

## Purpose

Run the Despatch Express backend and PostgreSQL 18 database locally via Docker Compose without installing PostgreSQL on the host.

## Prerequisite

Install and start [Docker Desktop](https://www.docker.com/products/docker-desktop/). Verify Docker is running:

```powershell
docker info
```

## Environment File

Docker Compose reads `.env.docker` for the `server` container:

- Ensure `.env.docker` exists locally (gitignored and dockerignored).
- Copy JWT secrets from `.env` or set development-only values for `RIDER_JWT_SECRET` and `CUSTOMER_JWT_SECRET`.
- `DATABASE_URL` in `.env.docker` points to the Compose service hostname `db`:
  `postgresql://despatch:despatch_dev@db:5432/despatch_db`

## Daily Commands

Using npm scripts from [package.json](../../package.json):

```powershell
# Build and start PostgreSQL + Express API (with hot reload via node --watch)
npm run docker:up

# Stop containers while preserving database volume (pgdata)
npm run docker:down

# Reset everything including database volume (CAUTION: deletes all local DB data!)
npm run docker:reset
```

Or via Docker Compose directly:

```powershell
# Start in background
docker compose up --build -d

# Check container status & follow logs
docker compose ps
docker compose logs -f server

# Run Drizzle migrations inside the running server container (or against host port 5433)
docker compose exec server npm run db:migrate
```

## Notes

- Host PostgreSQL port mapping is **`5433:5432`** (`db` service) to avoid conflicting with any local PostgreSQL on `5432`.
- Persistent PostgreSQL data lives in volume `pgdata` mounted at `/var/lib/postgresql` (PostgreSQL 18 requirement).
- API is accessible at `http://localhost:5000/api/v1`.
