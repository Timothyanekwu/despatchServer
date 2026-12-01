# Manual Work: Local Environment Setup

## Purpose

Configure environment variables safely for host-based Node.js development or Docker Compose without exposing secrets in Git.

## Required Files

- `.env` — Local host development variables (used by `npm run dev`, `npm start`, `npm run db:generate`, `npm run db:migrate`). **Gitignored and Dockerignored.**
- `.env.docker` — Docker Compose runtime variables for the `server` service. **Gitignored and Dockerignored.**
- `.env.example` — Safe template with placeholder values only (committed to Git).

## Required Environment Variables

```env
# Server
PORT=5000
NODE_ENV=development

# JWT (use long random strings; Customer and Rider secrets MUST differ)
CUSTOMER_JWT_SECRET=replace_with_a_long_random_secret
CUSTOMER_JWT_EXPIRES_IN=7d
RIDER_JWT_SECRET=replace_with_a_long_random_secret
RIDER_JWT_EXPIRES_IN=7d

# PostgreSQL (local Docker on host port 5433, or hosted Neon with sslmode=verify-full)
DATABASE_URL=postgresql://user:password@host/database?sslmode=verify-full
```

## Setup Steps

1. Copy `.env.example` to `.env` and fill in your real local/dev secrets.
2. Never commit `.env` or `.env.docker`, and never paste real secrets or database URLs into AI chats or documentation.
3. Run `npm install` if running on the host, then `npm run db:migrate` and `npm run dev`.
