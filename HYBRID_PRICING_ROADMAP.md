# Hybrid Pricing System — Sub-Roadmap

> A phased roadmap to build a complete hybrid pricing system (algorithm + negotiation) for your despatch backend. Designed so you can **pause after Phase 2** with a fully functional MVP, then continue when ready.

---

## Architecture Overview

```mermaid
graph TD
    A["Phase 1: Foundation"] --> B["Phase 2: Algorithm Pricing"]
    B --> C["⏸️ MVP PAUSE POINT"]
    C --> D["Phase 3: Negotiation Engine"]
    D --> E["Phase 4: Smart Pricing"]
    E --> F["Phase 5: Analytics & Optimization"]

    style C fill:#22c55e,stroke:#16a34a,color:#fff,stroke-width:3px
    style A fill:#3b82f6,stroke:#2563eb,color:#fff
    style B fill:#3b82f6,stroke:#2563eb,color:#fff
    style D fill:#f59e0b,stroke:#d97706,color:#fff
    style E fill:#f59e0b,stroke:#d97706,color:#fff
    style F fill:#8b5cf6,stroke:#7c3aed,color:#fff
```

---

## Phase 1 — Pricing Foundation (Schemas & Utilities)

> **Goal:** Set up the data layer that everything else builds on.

### Tasks

| # | Task | Status | Details |
|---|------|:------:|---------|
| 1.1 | **Create `riderPricing` schema** | ✅ Done | Stores each rider's rate card — base fee, per-km rate, broken down by distance brackets and vehicle type |
| 1.2 | **Create `distanceBracket` enum** | ✅ Done | Standard distance ranges: `0_3KM`, `3_10KM`, `10_25KM`, `25_PLUS_KM` |
| 1.3 | **Update `delivery` schema** | ✅ Done | Added `estimatedPrice`, `finalPrice`, `pricingMethod` (enum: `ALGORITHM`, `NEGOTIATED`, `MANUAL`) |
| 1.4 | **Build resilient distance utility** | ✅ Done | Real road routing via OSRM with 2s timeout + Haversine (1.3x road factor) fallback |
| 1.5 | **Create rider pricing survey API** | ✅ Done | `POST /api/v1/rider/pricing` & `GET /api/v1/rider/pricing` |
| 1.6 | **Migration** | ✅ Done | Generated SQL migration `0004_furry_scalphunter.sql` |

### New Schema: `riderPricing`

```js
// What this table looks like:
riderPricing = {
  id,
  riderId,           // → rider.id
  vehicleId,         // → vehicle.id (rates differ per vehicle)
  distanceBracket,   // enum: "0_3KM", "3_10KM", "10_25KM", "25_PLUS_KM"
  baseFee,           // flat fee for this bracket (in smallest currency unit)
  perKmRate,         // additional per-km charge
  isActive,          // rider can deactivate old rate cards
  createdAt,
  updatedAt,
}
```

### Updated `delivery` fields

```diff
  price: integer("price"),                            // Kept for backwards compatibility
+ estimatedPrice: integer("estimatedPrice"),        // algorithm-generated
+ finalPrice: integer("finalPrice"),                 // what was actually charged
+ pricingMethod: pricingMethod("pricingMethod"),     // ALGORITHM | NEGOTIATED | MANUAL
```

---

## Phase 2 — Algorithm-Based Pricing

> **Goal:** Customer gets an instant price estimate when requesting a delivery. No human back-and-forth needed.

### Tasks

| # | Task | Status | Details |
|---|------|:------:|---------|
| 2.1 | **Build pricing engine service** | ✅ Done | `calculateEstimatedPrice(...)` → uses OSRM/Haversine + rider rate card → returns price |
| 2.2 | **Integrate into delivery creation** | ✅ Done | `POST /api/v1/customer/delivery/create-delivery` auto-calculates and attaches `estimatedPrice` if omitted |
| 2.3 | **Price preview endpoint** | ✅ Done | `POST /api/v1/customer/delivery/estimate` — preview quote before ordering |
| 2.4 | **Fallback: default pricing** | ✅ Done | System-wide defaults if rider has no rate card |
| 2.5 | **Validation & guardrails** | ✅ Done | Minimum and maximum price limits per bracket |
| 2.6 | **Auto-set `finalPrice = estimatedPrice`**| ✅ Done | Delivery created with matching final price for MVP |

### Pricing Algorithm (Pseudocode)

```
function calculatePrice(pickup, delivery, riderId, vehicleId):
    distance = fetchRoadDistanceOSRM(pickup, delivery) || (haversine * 1.3)
    bracket  = getBracket(distance)                  // "0_3KM", "3_10KM", etc.
    rateCard = getRiderRate(riderId, vehicleId, bracket)

    if no rateCard:
        rateCard = getSystemDefault(bracket)

    estimatedPrice = rateCard.baseFee + (distance * rateCard.perKmRate)

    // Apply guardrails
    estimatedPrice = clamp(estimatedPrice, MIN_PRICE, MAX_PRICE)

    return estimatedPrice
```

---

## ⏸️ MVP PAUSE POINT — Safe to Ship Here

> [!IMPORTANT]
> **Phases 1 + 2 are complete.** The system works end-to-end:
>
> 1. Rider registers → onboards vehicle → fills pricing survey (`POST /api/v1/rider/pricing`)
> 2. Customer gets price estimate (`POST /api/v1/customer/delivery/estimate`)
> 3. Customer places delivery (`POST /api/v1/customer/delivery/create-delivery`)
> 4. Delivery is created with calculated road distance, estimated price, and algorithm pricing method
>
> **To resume later:** Just continue with Phase 3 below. All database schemas and endpoints are forward-compatible — no breaking changes needed.

---

## Phase 3 — Negotiation Engine *(Post-MVP)*

> **Goal:** Allow customers to counter-offer if the estimated price feels too high, and riders to respond.

### Tasks

| # | Task | Details |
|---|------|---------|
| 3.1 | **Create `priceNegotiation` schema** | Tracks offer/counter-offer rounds, linked to a delivery |
| 3.2 | **Add negotiation status to delivery** | New enum values: `AWAITING_PRICE_AGREEMENT` before `Pending` |
| 3.3 | **Negotiation endpoints** | `POST /delivery/:id/negotiate` (customer sends counter-offer), `POST /delivery/:id/respond` (rider accepts/rejects/counters) |
| 3.4 | **Round limits** | Max 3 negotiation rounds, then auto-expire the request |
| 3.5 | **Timeout logic** | Each party has N minutes to respond, otherwise auto-decline |
| 3.6 | **Update `finalPrice` on agreement** | When both parties agree, set `finalPrice` and `pricingMethod = 'NEGOTIATED'` |
| 3.7 | **Notification hooks** | Emit events (for push notifications/WebSockets) when offers are made |

### New Schema: `priceNegotiation`

```js
priceNegotiation = {
  id,
  deliveryId,        // → delivery.id
  round,             // 1, 2, 3
  offeredBy,         // enum: "CUSTOMER" | "RIDER"
  amount,            // the proposed price
  status,            // enum: "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED"
  expiresAt,         // auto-expire timestamp
  createdAt,
}
```

### Negotiation Flow

```mermaid
sequenceDiagram
    participant C as Customer
    participant S as Server
    participant R as Rider

    C->>S: Request delivery
    S->>C: Estimated price: ₦2,500
    C->>S: Counter-offer: ₦2,000
    S->>R: Customer offers ₦2,000
    R->>S: Counter: ₦2,200
    S->>C: Rider offers ₦2,200
    C->>S: Accept ₦2,200
    S->>S: Set finalPrice = ₦2,200, method = NEGOTIATED
    S->>R: ✅ Delivery confirmed
```

---

## Phase 4 — Smart Pricing *(Post-MVP)*

> **Goal:** Use historical data from Phases 2 & 3 to make the algorithm smarter over time.

### Tasks

| # | Task | Details |
|---|------|---------|
| 4.1 | **Demand-based multiplier** | Track active deliveries per area → apply surge multiplier (1.0x – 2.0x) during high demand |
| 4.2 | **Negotiation feedback loop** | If riders consistently negotiate UP from estimates, auto-adjust their bracket rates. If customers consistently negotiate DOWN, flag the rider's rates as above market |
| 4.3 | **Time-of-day pricing** | Optional modifiers for peak hours, late night, weekends |
| 4.4 | **Category-based modifiers** | Fragile goods (`ELECTRONICS`), perishables (`FOOD`) carry a surcharge |
| 4.5 | **Rider reputation factor** | Higher-rated riders can charge a small premium |

---

## Phase 5 — Analytics & Optimization *(Post-MVP)*

> **Goal:** Give riders and platform admins visibility into pricing performance.

### Tasks

| # | Task | Details |
|---|------|---------|
| 5.1 | **Rider earnings dashboard data** | API for: total earnings, average price per delivery, most profitable routes |
| 5.2 | **Price acceptance rate** | Track what % of estimated prices are accepted vs negotiated — per rider and system-wide |
| 5.3 | **Market rate insights** | Show riders how their rates compare to the average in their area |
| 5.4 | **Admin pricing controls** | Platform-wide min/max overrides, seasonal adjustments, promotional pricing |
| 5.5 | **A/B testing hooks** | Test different pricing strategies per region or rider cohort |

---

## Summary Timeline

| Phase | Scope | Depends On | Can Pause After? |
|-------|-------|------------|:---:|
| **Phase 1** | Schemas, distance utility, rate card API | Existing rider/vehicle system | ❌ (no pricing yet) |
| **Phase 2** | Pricing algorithm, estimate endpoint, guardrails | Phase 1 | ✅ **MVP (Currently Here)** |
| **Phase 3** | Negotiation engine, counter-offers, timeouts | Phase 2 | ✅ |
| **Phase 4** | Surge pricing, feedback loops, smart modifiers | Phase 3 + data | ✅ |
| **Phase 5** | Analytics, dashboards, A/B testing | Phase 4 + data | ✅ |
