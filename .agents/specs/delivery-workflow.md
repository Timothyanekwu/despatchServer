# Feature: Core Delivery Workflow

**Status:** Completed (MVP)

## 1. Purpose

Manage the end-to-end delivery lifecycle between Customers (creating, viewing, and cancelling deliveries) and Riders (browsing pending jobs, accepting with an approved vehicle, confirming pickup, completing delivery, and releasing jobs if cancelled).

## 2. Scope

### Included
- Customer delivery creation (`POST /api/v1/customer/delivery/create-delivery`), cancellation (`PATCH /api/v1/customer/delivery/cancel-delivery`), and history (`GET /api/v1/customer/delivery/history`).
- Rider pending delivery feed (`GET /api/v1/rider/delivery/pending-deliveries`), acceptance (`PATCH /api/v1/rider/delivery/accept-delivery`), pickup confirmation (`PATCH /api/v1/rider/delivery/confirm-pickup`), delivery completion (`PATCH /api/v1/rider/delivery/delivered-product`), cancellation (`PATCH /api/v1/rider/delivery/cancel-delivery`), and history (`GET /api/v1/rider/delivery/history`).
- Status filtering (`deliveryStatus`) and sorting (`orderBy`: `latest`, `oldest`, `priceAsc`, `priceDesc`).

### Excluded
- Real-time GPS tracking, push notifications, or WebSockets.
- Price negotiation rounds (Phase 3 post-MVP).
- Online payment checkout execution.

## 3. Actors

- **Customer** (`verifyCustomerToken`)
- **Rider** (`verifyRiderToken`)

## 4. Business Rules

1. **[Confirmed]** New deliveries always start with `deliveryStatus: "Pending"` enforced server-side (`deliveryService.js`).
2. **[Confirmed]** Pickup and delivery coordinates (`pickupLatitude`, `pickupLongitude`, `deliveryLatitude`, `deliveryLongitude`) are required at creation.
3. **[Confirmed]** If `estimatedPrice` (or legacy `price`) is omitted during creation, the pricing engine calculates it automatically and sets `finalPrice = estimatedPrice` and `pricingMethod = "ALGORITHM"`.
4. **[Confirmed]** A rider can only accept a `Pending` delivery using a vehicle they own (`vehicle.riderId === riderId`) that has `vehicle.isApproved === true`; otherwise `403`.
5. **[Confirmed]** State transitions are enforced atomically in SQL `WHERE` clauses:
   - Accept: `Pending` → `Accepted` (sets `riderId`, `vehicleId`)
   - Confirm pickup: `Accepted` (assigned to caller) → `In_transit`
   - Complete delivery: `In_transit` (assigned to caller) → `Delivered`
   - Customer cancel: `Pending` | `Accepted` | `In_transit` (owned by caller) → `Cancelled`
   - Rider cancel: `Accepted` | `In_transit` (assigned to caller) → `Pending` (clears `riderId: null`, `vehicleId: null`)
6. **[Confirmed]** Empty history or empty pending-delivery queries throw `AppError` with `404`.

## 5. State Transition Diagram

```text
  [Customer creates]
         │
         ▼
     Pending ◄─────── [Rider cancels from Accepted / In_transit]
      │    │
      │    └────────► Cancelled [Customer cancels from Pending / Accepted / In_transit]
      ▼ (Rider accepts with approved vehicle)
    Accepted
      │
      ▼ (Rider confirms pickup)
   In_transit
      │
      ▼ (Rider delivers)
   Delivered
```

## 6. Implemented Endpoints

| Role | Method | Endpoint | Purpose |
|------|--------|----------|---------|
| Customer | `POST` | `/api/v1/customer/delivery/create-delivery` | Create new delivery |
| Customer | `PATCH` | `/api/v1/customer/delivery/cancel-delivery` | Cancel customer's delivery |
| Customer | `GET` | `/api/v1/customer/delivery/history` | List customer deliveries (`deliveryStatus`, `orderBy`) |
| Rider | `GET` | `/api/v1/rider/delivery/pending-deliveries` | List `Pending` deliveries (`orderBy`) |
| Rider | `PATCH` | `/api/v1/rider/delivery/accept-delivery` | Accept delivery with `vehicleId` |
| Rider | `PATCH` | `/api/v1/rider/delivery/confirm-pickup` | Mark `Accepted` → `In_transit` |
| Rider | `PATCH` | `/api/v1/rider/delivery/delivered-product` | Mark `In_transit` → `Delivered` |
| Rider | `PATCH` | `/api/v1/rider/delivery/cancel-delivery` | Release delivery back to `Pending` |
| Rider | `GET` | `/api/v1/rider/delivery/history` | List rider's deliveries (`deliveryStatus`, `orderBy`) |

## 7. Database Implications

- Table: `delivery` (`src/models/deliverySchema.js`).
- Enums: `deliveryStatus`, `productCategory`, `paymentType`, `pricingMethod`.
- Migrations: `0003_brainy_ozymandias.sql`, `0004_furry_scalphunter.sql`.

## 8. Security Considerations

- Actor identity (`customerId` / `riderId`) is always read from the verified JWT, never from the request body.
- Cross-customer and cross-rider mutations fail with `400`/`403`/`404` because `WHERE` predicates bind the authenticated actor ID.

## 9. Acceptance Criteria

- [x] Customers can create, cancel, and query history of their own deliveries.
- [x] Riders can view pending deliveries, accept with an approved owned vehicle, progress status through `In_transit` to `Delivered`, and release jobs back to `Pending`.
- [x] Invalid status transitions or unauthorized vehicle/delivery access return explicit `400`/`403`/`404` errors via `AppError`.
