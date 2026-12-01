# Feature: Hybrid Pricing System — MVP (Phases 1 & 2)

**Status:** Completed (MVP Pause Point — Phases 3–5 remain in [HYBRID_PRICING_ROADMAP.md](../../HYBRID_PRICING_ROADMAP.md))

## 1. Purpose

Give riders control over distance-bracketed rate cards per vehicle while providing customers with instant, resilient algorithm-calculated price estimates and automatic delivery pricing before order placement.

## 2. Scope

### Included (Phases 1 & 2)
- `rider_pricing` schema & `distanceBracket` enum (`0_3KM`, `3_10KM`, `10_25KM`, `25_PLUS_KM`).
- Delivery pricing columns (`estimatedPrice`, `finalPrice`, `pricingMethod`).
- Resilient distance calculation (`src/utils/distance.js`) using OSRM driving distance (2s timeout) with Haversine × `1.3` road-factor fallback.
- Nominatim geocoding utility (`src/utils/geocode.js`, rate-limited 1 req/s, cached).
- Rider rate card management (`POST /api/v1/rider/pricing`, `GET /api/v1/rider/pricing`).
- Customer price estimate endpoint (`POST /api/v1/customer/delivery/estimate`).
- Integration with delivery creation (`createDelivery` auto-calculates `estimatedPrice` & `finalPrice` when omitted).

### Excluded (Post-MVP)
- Phase 3: Price negotiation rounds (`priceNegotiation` schema, counter-offers, timeouts).
- Phase 4: Surge multipliers, time-of-day/category modifiers, reputation premiums.
- Phase 5: Earnings analytics, market rate insights, A/B testing.

## 3. Actors

- **Rider** (`verifyRiderToken`) — Submits and retrieves per-vehicle pricing rate cards.
- **Customer** (`verifyCustomerToken`) — Requests price estimates and creates priced deliveries.

## 4. Business Rules

1. **[Confirmed]** Distance brackets are:
   - `0_3KM`: `distance <= 3` km
   - `3_10KM`: `3 < distance <= 10` km
   - `10_25KM`: `10 < distance <= 25` km
   - `25_PLUS_KM`: `distance > 25` km
2. **[Confirmed]** All monetary values (`baseFee`, `perKmRate`, `estimatedPrice`, `finalPrice`, `MIN_PRICE`, `MAX_PRICE`) are integers in **direct whole Naira (₦)**.
3. **[Confirmed]** Riders submit 1 to 4 brackets per batch (`riderPricingValidator`); all referenced `vehicleId`s must belong to `req.rider.id` and have `isApproved === true` (`403` otherwise).
4. **[Confirmed]** Submitting an existing `(riderId, vehicleId, distanceBracket)` upserts `baseFee`, `perKmRate`, `isActive: true`, and `updatedAt`.
5. **[Confirmed]** `calculateDistance` queries `router.project-osrm.org` with a 2,000ms abort timeout; on HTTP error, timeout, no route, or zero-distance anomaly for distinct points, it logs a warning and falls back to `calculateHaversineDistance(from, to, true)` (1.3× road factor).
6. **[Confirmed]** System default rates (`SYSTEM_DEFAULTS` in `src/services/pricingService.js`) apply when `riderId`/`vehicleId` are omitted or no active matching rate card exists:
   - `0_3KM`: `baseFee: 1000`, `perKmRate: 150`
   - `3_10KM`: `baseFee: 1200`, `perKmRate: 250`
   - `10_25KM`: `baseFee: 2500`, `perKmRate: 300`
   - `25_PLUS_KM`: `baseFee: 3500`, `perKmRate: 250`
7. **[Confirmed]** Estimated price is `clamp(baseFee + Math.round(distance * perKmRate), 1000, 50000)`.
8. **[Confirmed]** When `createDelivery` is called without `estimatedPrice` or `price`, it runs `calculateEstimatedPrice` and stores `estimatedPrice`, `finalPrice = estimatedPrice`, and `pricingMethod: "ALGORITHM"`.

## 5. Implemented Endpoints

| Role | Method | Endpoint | Purpose |
|------|--------|----------|---------|
| Rider | `POST` | `/api/v1/rider/pricing` | Upsert 1–4 bracket rate cards for owned approved vehicle(s) |
| Rider | `GET` | `/api/v1/rider/pricing` | Get active rate cards grouped by `vehicleId` (optional `?vehicleId=...`) |
| Customer | `POST` | `/api/v1/customer/delivery/estimate` | Preview trip distance, bracket, rates, and clamped `estimatedPrice` |

## 6. Database Implications

- Table: `rider_pricing` (`src/models/riderPricingSchema.js`), linked to `rider.id` and `vehicle.id`.
- Altered Table: `delivery` (`estimatedPrice`, `finalPrice`, `pricingMethod`).
- Migration: `drizzle/0004_furry_scalphunter.sql`.

## 7. Acceptance Criteria

- [x] Rider can create/update rate cards across any subset of the 4 distance brackets and retrieve them.
- [x] Non-owned or unapproved vehicles are rejected with `403`.
- [x] Customer estimate endpoint calculates road distance (with Haversine fallback), selects the matching bracket, applies rider rate card or system defaults, and clamps to ₦1,000–₦50,000.
- [x] Delivery creation auto-computes `estimatedPrice` and `finalPrice` when omitted.
