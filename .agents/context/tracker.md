# Despatch Server — Development Log

Chronological record of work completed on the **Despatch** backend (newest first).

## Logging Rules

- Add an entry whenever a meaningful feature, milestone, setup task, or bug fix is completed.
- Keep entries in reverse chronological order.
- Record completed work only; mention files, endpoints, migrations, decisions, and verification actually performed.
- Never include passwords, JWT secrets, API keys, or database connection strings.

---

## Development Entries

### 2026-11-30 — Group `GET /api/v1/rider/pricing` by `vehicleId`

**Status:** Completed

**Summary:**
Updated `getRiderPricing` in `src/services/pricingService.js` to return active rate cards grouped by `vehicleId` (`{ vehicleId, brackets }`) with brackets sorted in canonical distance order (`0_3KM`, `3_10KM`, `10_25KM`, `25_PLUS_KM`).

**Implementation details:**
- `src/services/pricingService.js` — Grouped `rider_pricing` rows into `[{ vehicleId, brackets }]` and sorted brackets via `BRACKET_ORDER`.
- `docs/RIDER_API.md`, `.agents/context/apis/api-documentation.md`, `.agents/specs/hybrid-pricing-mvp.md` — Updated response shape documentation.

---

### 2026-11-30 — Cap Registered Vehicles at 4 per Rider

**Status:** Completed

**Summary:**
Added a per-rider cap of 4 vehicles (`MAX_VEHICLES_PER_RIDER = 4`) in `src/services/vehicleRegistService.js` inside a transaction with a `FOR UPDATE` row lock on `rider` to prevent concurrent bypasses.

**Implementation details:**

- `src/services/vehicleRegistService.js` — Wrapped vehicle registration in `db.transaction`, locked `rider` row, counted existing vehicles for `riderId`, and threw `AppError("Maximum of 4 vehicles allowed per rider", 400)` when `>= 4`.
- `docs/RIDER_API.md`, `.agents/docs/business-rules.md`, `.agents/specs/auth-and-onboarding.md`, `.agents/context/apis/api-documentation.md` — Documented the 4-vehicle cap and `400` / `404` responses.

---

### 2026-11-28 — `.agents/` Knowledge Base Cleanup & Despatch Alignment

**Status:** Completed

**Summary:**
Replaced inherited AirRuppies specifications, docs, rules, context logs, and setup guides in `.agents/` with documentation tailored to the Despatch backend (`despatchServer`).

**Implementation details:**

- Removed obsolete AirRuppies specs, rules, API docs, error records, and Neon setup guides.
- Rewrote `.agents/specs/` for completed Despatch features: `auth-and-onboarding.md`, `delivery-workflow.md`, and `hybrid-pricing-mvp.md`.
- Rewrote `.agents/docs/`, `.agents/rules/`, `.agents/context/` (`tracker.md`, `decisions.md`, `apis/api-documentation.md`), `.agents/manual-work/`, and `.agents/prompts/` to match the implemented Node.js ESM, Express 5, Drizzle ORM, PostgreSQL, and Docker Compose architecture.

---

### 2026-10-21 — Hybrid Pricing System (Phases 1 & 2 MVP), Rider API Docs & Docker Setup (`35b5941`)

**Status:** Completed (MVP Pause Point)

**Summary:**
Implemented Phases 1 and 2 of `HYBRID_PRICING_ROADMAP.md`, added comprehensive Rider API integration documentation (`docs/RIDER_API.md`), and set up Docker Compose local development (`Dockerfile`, `docker-compose.yml`, `.env.docker`, `.dockerignore`).

**Implementation details:**

- `src/models/riderPricingSchema.js` — Created `rider_pricing` table and `distanceBracket` enum (`0_3KM`, `3_10KM`, `10_25KM`, `25_PLUS_KM`).
- `src/models/deliverySchema.js` — Added `estimatedPrice`, `finalPrice`, `pricingMethod` (`ALGORITHM`, `NEGOTIATED`, `MANUAL`), and delivery coordinate columns (`pickupLatitude`, `pickupLongitude`, `deliveryLatitude`, `deliveryLongitude`).
- `drizzle/0004_furry_scalphunter.sql` — Generated Drizzle migration for pricing and coordinate columns.
- `src/utils/distance.js` — Implemented OSRM driving route distance lookup (2s timeout) with Haversine × `1.3` urban road-factor fallback and `getDistanceBracket`.
- `src/utils/geocode.js` — Implemented rate-limited (1 req/s), cached OpenStreetMap Nominatim geocoding helper biased toward Nigeria (`countrycodes=ng`).
- `src/validators/pricingValidator.js` & `src/validators/deliveryValidator.js` — Added Zod validation for rate cards, price estimates, and delivery coordinates/pricing.
- `src/services/pricingService.js` & `src/controllers/pricingController.js` — Implemented `upsertRiderPricing`, `getRiderPricing`, and `calculateEstimatedPrice` with system defaults and ₦1,000–₦50,000 guardrails.
- `src/routes/riderPricingRoutes.js` & `src/routes/customerDeliveryRoutes.js` — Mounted `POST /api/v1/rider/pricing`, `GET /api/v1/rider/pricing`, and `POST /api/v1/customer/delivery/estimate`.
- `src/services/deliveryService.js` & `src/controllers/customerDeliveryController.js` — Integrated auto-calculated pricing into `createDelivery`.
- `src/db.js` — Registered `riderPricingSchema` and added `pg` v8.23+ `sslmode=verify-full` normalization.
- `Dockerfile`, `docker-compose.yml`, `.dockerignore`, `package.json` — Added `node:22-alpine` + `postgres:18-alpine3.23` Compose setup with `docker:up`, `docker:down`, and `docker:reset` scripts.
- `docs/RIDER_API.md` & `HYBRID_PRICING_ROADMAP.md` — Documented rider endpoints and full 5-phase pricing roadmap.

---

### Pre-Pricing Milestones (Git History)

- **`36d3fd6` — JWT Segregation, `AppError` & Response Standardization:** Segregated `CUSTOMER_JWT_SECRET` and `RIDER_JWT_SECRET`, enforced server-side `Pending` status on delivery creation, introduced `AppError` (`src/utils/customError.js`), and standardized controller response envelopes.
- **`60ae2b0` — Basic Delivery Workflow Logic:** Implemented delivery schema (`0003_brainy_ozymandias.sql`), validators, services, controllers, and customer/rider delivery routes.
- **`1a78ae6` — Customer Setup:** Added `customer` schema (`0002_happy_smasher.sql`), customer auth endpoints, and `verifyCustomerToken`.
- **`7b15116` — Vehicle Registration:** Added `vehicle` schema (`0001_even_giant_man.sql`), `POST /api/v1/vehicle/register`, and vehicle validation.
- **`baae2f8` — Rider Auth Setup:** Added `rider` signup/login, bcrypt password hashing, JWT issuance, and `verifyRiderToken`.
- **`92ae5d2` — Drizzle Setup:** Configured Drizzle ORM, `drizzle.config.js`, and initial migration (`0000_medical_nomad.sql`).
- **`5ad6476` — Server Setup:** Initialized Express 5 server (`server.js`), CORS, JSON parsing, request logger, `notFound`, `errorHandler`, and `/api/v1` root health check.
