# Architecture and Product Decisions — Despatch

Record durable decisions with rationale. Do not record guesses as decisions.

## ADR-001 — Node.js ESM, Express 5, and JavaScript
**Status:** Accepted  
**Decision:** Build the backend with Node.js (native ECMAScript Modules, `"type": "module"`), Express 5, and plain JavaScript (`.js`) with JSDoc where helpful.  
**Rationale:** Fast iteration with zero build/transpile step, native `node --watch` support in Node 22, and simple layered modules (`routes` → `controllers` → `services` → `models`).

## ADR-002 — PostgreSQL and Drizzle ORM
**Status:** Accepted  
**Decision:** Use PostgreSQL with Drizzle ORM and Drizzle Kit for schema definitions (`src/models/*.js`) and version-controlled SQL migrations (`drizzle/`).  
**Rationale:** Type-safe relational queries, explicit SQL migrations, and compatibility with both local Docker PostgreSQL and hosted PostgreSQL (e.g., Neon).

## ADR-003 — `pg` v8.23+ SSL Mode Normalization
**Status:** Accepted  
**Decision:** Normalize `sslmode` query parameters `prefer`, `require`, and `verify-ca` to `verify-full` in both `src/db.js` and `drizzle.config.js`.  
**Rationale:** Prevents `pg` v8.23+ connection warnings/aborts while preserving strict TLS verification for hosted PostgreSQL connections.

## ADR-004 — Segregated Customer and Rider Authentication
**Status:** Accepted (`36d3fd6`)  
**Decision:** Maintain separate `customer` and `rider` tables, separate JWT secrets (`CUSTOMER_JWT_SECRET` vs `RIDER_JWT_SECRET`), and separate middleware (`verifyCustomerToken` vs `verifyRiderToken`).  
**Rationale:** Prevents cross-role token acceptance so a customer JWT can never authenticate rider routes or vice versa.

## ADR-005 — Server-Side Delivery Status & Ownership Enforcement
**Status:** Accepted (`36d3fd6`)  
**Decision:** Force `deliveryStatus: "Pending"` server-side on delivery creation, derive actor IDs exclusively from verified JWTs (`req.customer.id`, `req.rider.id`), and enforce state transitions atomically in SQL `WHERE` clauses.  
**Rationale:** Prevents status spoofing, cross-user tampering, and double-acceptance race conditions.

## ADR-006 — Hybrid Pricing Architecture (OSRM + Haversine Fallback & Direct Naira Units)
**Status:** Accepted (`35b5941`)  
**Decision:**
1. Query OSRM (`router.project-osrm.org`) with a strict 2s timeout for road distance, falling back automatically to Haversine × `1.3` urban road factor.
2. Store and compute pricing (`baseFee`, `perKmRate`, `estimatedPrice`, `finalPrice`, system defaults, and `₦1,000–₦50,000` guardrails) in direct whole Naira (₦).
3. Defer price negotiation (Phase 3), smart surge/modifiers (Phase 4), and analytics (Phase 5) to post-MVP phases per `HYBRID_PRICING_ROADMAP.md`.  
**Rationale:** Delivers instant, resilient quotes for MVP without blocking on external routing outages or complex multi-round negotiation state.

## ADR-007 — Docker Compose Local Development Environment
**Status:** Accepted (`35b5941`)  
**Decision:** Provide `Dockerfile` (`node:22-alpine`) and `docker-compose.yml` (`postgres:18-alpine3.23` on host port `5433` with `pgdata` mounted at `/var/lib/postgresql`, plus `server` with `node --watch server.js` using `.env.docker`).  
**Rationale:** Reproducible local stack that avoids port `5432` conflicts on the host and respects PostgreSQL 18's `/var/lib/postgresql` volume layout.
