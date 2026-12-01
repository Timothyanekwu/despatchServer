# Despatch Server — Project Overview

## Purpose

Provide the centralized backend API for **Despatch**, a delivery and logistics platform where customers request item pickups/deliveries and independent dispatch riders register vehicles, configure distance-based pricing rate cards, and fulfill delivery jobs.

## Actors

1. **Customer:** Signs up, logs in, requests delivery price estimates, creates delivery orders, cancels active deliveries, and views delivery history.
2. **Rider (Despatch Rider):** Signs up, logs in, registers delivery vehicles, configures bracketed pricing rate cards per vehicle, browses pending deliveries, accepts jobs, confirms pickup (`In_transit`), marks deliveries complete (`Delivered`), cancels assigned jobs back to the pending pool, and views delivery/vehicle history.

## Tech Stack

- **Runtime:** Node.js (v22+ ESM)
- **Framework:** Express 5 (`express@^5.2.1`)
- **Database:** PostgreSQL (local Docker `postgres:18-alpine3.23` or hosted Neon PostgreSQL)
- **ORM & Migrations:** Drizzle ORM (`drizzle-orm@^0.45.2`) + Drizzle Kit (`drizzle-kit@^0.31.10`)
- **Validation:** Zod (`zod@^4.1.13`)
- **Auth & Security:** `bcrypt` + `jsonwebtoken` (segregated `CUSTOMER_JWT_SECRET` and `RIDER_JWT_SECRET`)
- **Routing & Geocoding:** OSRM public driving route API (`router.project-osrm.org`) with Haversine (1.3x road factor) fallback; OpenStreetMap Nominatim geocoding utility (`src/utils/geocode.js`)

## Current Project Stage

- **MVP Core + Hybrid Pricing Phases 1 & 2 Complete:**
  - Customer & Rider auth (`signup`, `login`)
  - Vehicle registration & rider vehicle listing
  - Full delivery lifecycle (`Pending` → `Accepted` → `In_transit` → `Delivered` / `Cancelled`)
  - Hybrid pricing foundation (`rider_pricing` rate cards, `POST /api/v1/rider/pricing`, `GET /api/v1/rider/pricing`, `POST /api/v1/customer/delivery/estimate`, auto-pricing on delivery creation with OSRM/Haversine distance and ₦1,000–₦50,000 guardrails)
  - Docker Compose setup (`Dockerfile`, `docker-compose.yml`) and Rider integration docs (`docs/RIDER_API.md`)
- **Post-MVP Roadmap:** Phases 3–5 in root [HYBRID_PRICING_ROADMAP.md](../../HYBRID_PRICING_ROADMAP.md) (Negotiation Engine, Smart Pricing, Analytics & Optimization).
