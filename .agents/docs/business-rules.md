# Business Rules

## Confirmed Baseline

### Accounts & Authentication

- **Two segregated user categories:** `customer` and `rider` have separate tables, routes, JWT secrets (`CUSTOMER_JWT_SECRET` / `RIDER_JWT_SECRET`), and auth middleware.
- Emails are unique within `customer` and within `rider` independently.
- Passwords are hashed with `bcrypt` (cost factor 10) and must be at least 8 characters with uppercase, lowercase, digit, and special character (`!@#$%^&*`).

### Vehicles

- Only authenticated riders can register vehicles (`POST /api/v1/vehicle/register`).
- Each rider can register a maximum of **4 vehicles** (`MAX_VEHICLES_PER_RIDER = 4`).
- Plate numbers must be unique across registered vehicles (`409` if duplicate).
- A rider can only accept deliveries or configure pricing rate cards using a vehicle that belongs to them and has `isApproved === true`.
- Currently in MVP (`vehicleRegistService.js`), newly registered vehicles are auto-set to `isApproved: true`.

### Delivery Lifecycle

- **Creation:** Always starts as `Pending` (enforced server-side regardless of request payload).
- **Acceptance:** Rider selects an approved vehicle they own and accepts a `Pending` delivery (`Pending` → `Accepted`, setting `riderId` and `vehicleId`). Atomic SQL update prevents double-acceptance.
- **Pickup Confirmation:** Assigned rider confirms pickup (`Accepted` → `In_transit`).
- **Delivery Completion:** Assigned rider marks delivery completed (`In_transit` → `Delivered`).
- **Customer Cancellation:** Customer can cancel their own delivery while it is `Pending`, `Accepted`, or `In_transit` → `Cancelled`.
- **Rider Cancellation:** Assigned rider can cancel an `Accepted` or `In_transit` delivery → reverts status to `Pending` and clears `riderId = null` and `vehicleId = null` so another rider can pick it up.
- **Pending Pool Visibility:** `GET /api/v1/rider/delivery/pending-deliveries` lists `Pending` deliveries, sortable by `priceAsc`, `priceDesc`, `latest` (default), or `oldest`.

### Hybrid Pricing (Phases 1 & 2 MVP)

- **Distance Brackets:**
  - `0_3KM`: `distance <= 3` km
  - `3_10KM`: `3 < distance <= 10` km
  - `10_25KM`: `10 < distance <= 25` km
  - `25_PLUS_KM`: `distance > 25` km
- **Pricing Units:** All monetary values in `pricingService.js` (`SYSTEM_DEFAULTS`, `MIN_PRICE`, `MAX_PRICE`) are in **direct whole Naira (₦)** (e.g., `1000` = ₦1,000). _(Note: A legacy schema comment mentions kobo, but the active service and docs operate in whole Naira.)_
- **Formula:** `rawPrice = baseFee + Math.round(distance * perKmRate)`, clamped to `[₦1,000, ₦50,000]`.
- **Fallback:** If `riderId` + `vehicleId` are omitted or have no active rate card for the bracket, `SYSTEM_DEFAULTS` apply (`usedDefault: true`).
- **Delivery Creation Pricing:** If the customer omits `estimatedPrice` (and legacy `price`), `createDelivery` computes `estimatedPrice` via `calculateEstimatedPrice`, sets `finalPrice = estimatedPrice`, and sets `pricingMethod = "ALGORITHM"`.

## Unresolved / Post-MVP Scope (Do Not Invent)

- **Negotiation Engine (Phase 3):** Counter-offer rounds, `AWAITING_PRICE_AGREEMENT` status, timeouts, and notifications (see `HYBRID_PRICING_ROADMAP.md`).
- **Smart Pricing & Analytics (Phases 4–5):** Surge multipliers, time-of-day/category modifiers, rider earnings analytics.
- **Admin Role / Manual Vehicle Approval:** Replacing auto-approval (`isApproved: true`) with admin review.
- **Online Payment Gateway:** `ONLINE` vs `COD` is recorded as an enum, but payment gateway processing is not yet implemented.
