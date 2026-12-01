# API Endpoint Registry — Despatch

All endpoints are mounted under `/api/v1` in `server.js`. Standard success responses return `{"success": true, "message": "...", "data": ...}` and error responses return `{"success": false, "message": "...", "error": "..."}` (auth middleware currently returns `401 {"message": "Unauthorized..."}`).

For frontend rider-app integration payloads and examples, also see [docs/RIDER_API.md](../../../docs/RIDER_API.md).

---

## 1. Health

### 1.1 API Root Check

- **Method:** `GET`
- **Endpoint:** `/api/v1`
- **Authentication:** Not required
- **Success:** `200 OK` (`{ success: true, message: "Despatch API is running 🚀" }`)
- **Implementation:** `src/routes/index.js`

---

## 2. Customer Authentication

### 2.1 Customer Signup

- **Method:** `POST`
- **Endpoint:** `/api/v1/auth/customer/signup`
- **Authentication:** Not required
- **Request:** `name` (min 3), `email`, `phoneNumber` (min 11 digits, numeric), `address` (min 3), `password` (min 8, upper/lower/digit/special `!@#$%^&*`).
- **Business Logic:** Checks email uniqueness in `customer`, hashes password with bcrypt (10 rounds), creates customer, signs JWT with `CUSTOMER_JWT_SECRET`.
- **Success:** `201 Created` with `{ data: { name, email, phoneNumber, address }, token }`.
- **Errors:** `400` validation failed; `409` email already exists.
- **Database:** `customer`
- **Implementation:** `src/routes/customerAuthRoutes.js`, `src/controllers/customerAuthController.js`, `src/services/authService.js`, `src/validators/authValidator.js`

### 2.2 Customer Login

- **Method:** `POST`
- **Endpoint:** `/api/v1/auth/customer/login`
- **Authentication:** Not required
- **Request:** `email`, `password` (min 8).
- **Business Logic:** Looks up customer by email, verifies bcrypt password, signs JWT with `CUSTOMER_JWT_SECRET`.
- **Success:** `200 OK` with `{ data: { name, email, phoneNumber, address }, token }`.
- **Errors:** `400` validation failed; `401` invalid email or password.
- **Database:** `customer`
- **Implementation:** `src/routes/customerAuthRoutes.js`, `src/controllers/customerAuthController.js`, `src/services/authService.js`

---

## 3. Rider Authentication

### 3.1 Rider Signup

- **Method:** `POST`
- **Endpoint:** `/api/v1/auth/rider/signup`
- **Authentication:** Not required
- **Request:** `name`, `email`, `phoneNumber`, `address`, `password` (same rules as Customer Signup).
- **Business Logic:** Checks email uniqueness in `rider`, hashes password with bcrypt (10 rounds), creates rider, signs JWT with `RIDER_JWT_SECRET`.
- **Success:** `201 Created` with `{ data: { name, email, phoneNumber, address }, token }`.
- **Errors:** `400` validation failed; `409` email already exists.
- **Database:** `rider`
- **Implementation:** `src/routes/riderAuthRoutes.js`, `src/controllers/riderAuthController.js`, `src/services/authService.js`

### 3.2 Rider Login

- **Method:** `POST`
- **Endpoint:** `/api/v1/auth/rider/login`
- **Authentication:** Not required
- **Request:** `email`, `password` (min 8).
- **Business Logic:** Looks up rider by email, verifies bcrypt password, signs JWT with `RIDER_JWT_SECRET`.
- **Success:** `200 OK` with `{ data: { name, email, phoneNumber, address }, token }`.
- **Errors:** `400` validation failed; `401` invalid email or password.
- **Database:** `rider`
- **Implementation:** `src/routes/riderAuthRoutes.js`, `src/controllers/riderAuthController.js`, `src/services/authService.js`

---

## 4. Vehicles (Rider)

### 4.1 Register Vehicle

- **Method:** `POST`
- **Endpoint:** `/api/v1/vehicle/register`
- **Authentication:** Rider JWT (`verifyRiderToken`)
- **Request:** `vehicleType` (`BICYCLE`|`BIKE`|`CAR`|`VAN`|`TRUCK`|`TRAILER`|`BUS`), `goodsType`, `selfie`, `vehicleImage`, `licenseImage`, `plateNumber`, `vehicleModel`.
- **Business Logic:** Locks the rider row in a transaction, enforces a maximum of 4 vehicles per rider, checks duplicate `plateNumber`, and inserts the vehicle bound to `req.rider.id` with `isApproved: true` (MVP).
- **Success:** `201 Created` with sanitized vehicle data.
- **Errors:** `400` validation failed or maximum of 4 vehicles reached; `401` unauthorized; `404` rider not found; `409` duplicate plate number.
- **Database:** `vehicle`
- **Implementation:** `src/routes/vehicleRegistRoutes.js`, `src/controllers/vehicleRegistController.js`, `src/services/vehicleRegistService.js`, `src/validators/vehicleValidator.js`

### 4.2 Get Rider Vehicles

- **Method:** `GET`
- **Endpoint:** `/api/v1/rider/delivery/get-vehicles`
- **Authentication:** Rider JWT (`verifyRiderToken`)
- **Business Logic:** Fetches all vehicles owned by `req.rider.id`.
- **Success:** `200 OK` with vehicle array.
- **Errors:** `401` unauthorized; `404` no vehicles found.
- **Database:** `vehicle`
- **Implementation:** `src/routes/riderDeliveryRoutes.js`, `src/controllers/riderDeliveryController.js`, `src/services/deliveryService.js`

---

## 5. Customer Delivery & Pricing

### 5.1 Calculate Delivery Price Estimate

- **Method:** `POST`
- **Endpoint:** `/api/v1/customer/delivery/estimate`
- **Authentication:** Customer JWT (`verifyCustomerToken`)
- **Request:** `pickupLatitude`, `pickupLongitude`, `deliveryLatitude`, `deliveryLongitude`, optional `pickupAddress`, `deliveryAddress`, `riderId`, `vehicleId`.
- **Business Logic:** Computes driving distance via OSRM (2s timeout) with Haversine × 1.3 fallback, maps to `distanceBracket`, looks up active rider rate card (if `riderId` & `vehicleId` provided) or `SYSTEM_DEFAULTS`, calculates `baseFee + Math.round(distance * perKmRate)`, and clamps to `[1000, 50000]` Naira.
- **Success:** `200 OK` with `distance`, `bracket`, `estimatedPrice`, `baseFee`, `perKmRate`, `usedDefault`, and coordinates.
- **Errors:** `400` validation failed; `401` unauthorized.
- **Database:** `rider_pricing` (read, optional)
- **Implementation:** `src/routes/customerDeliveryRoutes.js`, `src/controllers/pricingController.js`, `src/services/pricingService.js`, `src/validators/pricingValidator.js`

### 5.2 Create Delivery

- **Method:** `POST`
- **Endpoint:** `/api/v1/customer/delivery/create-delivery`
- **Authentication:** Customer JWT (`verifyCustomerToken`)
- **Request:** `productName`, optional `productDescription`, `productImage`, `productCategory`, `senderPhone`, `pickupAddress`, optional `pickupNote`, `pickupLatitude`, `pickupLongitude`, `recieverName`, `recieverEmail`, `recieverContact`, `deliveryAddress`, optional `deliveryNote`, `deliveryLatitude`, `deliveryLongitude`, `paymentType` (`ONLINE`|`COD`), optional `estimatedPrice`, optional `price`, optional `quantity` (default 1).
- **Business Logic:** Auto-calculates `estimatedPrice` via `calculateEstimatedPrice` if omitted; sets `finalPrice = estimatedPrice`, `pricingMethod = "ALGORITHM"`, and forces `deliveryStatus = "Pending"` server-side.
- **Success:** `201 Created` with created delivery record.
- **Errors:** `400` validation failed; `401` unauthorized.
- **Database:** `delivery`, `rider_pricing` (optional read)
- **Implementation:** `src/routes/customerDeliveryRoutes.js`, `src/controllers/customerDeliveryController.js`, `src/services/deliveryService.js`, `src/validators/deliveryValidator.js`

### 5.3 Customer Cancel Delivery

- **Method:** `PATCH`
- **Endpoint:** `/api/v1/customer/delivery/cancel-delivery`
- **Authentication:** Customer JWT (`verifyCustomerToken`)
- **Request:** `deliveryId` (UUID) in JSON body.
- **Business Logic:** Updates status to `Cancelled` only if owned by `req.customer.id` and currently `Pending`, `Accepted`, or `In_transit`.
- **Success:** `200 OK` with updated delivery.
- **Errors:** `400` invalid UUID or delivery not found / cannot be cancelled; `401` unauthorized.
- **Database:** `delivery`
- **Implementation:** `src/routes/customerDeliveryRoutes.js`, `src/controllers/customerDeliveryController.js`, `src/services/deliveryService.js`

### 5.4 Customer Delivery History

- **Method:** `GET`
- **Endpoint:** `/api/v1/customer/delivery/history`
- **Authentication:** Customer JWT (`verifyCustomerToken`)
- **Query Params:** Optional `deliveryStatus` (`Pending`|`Accepted`|`In_transit`|`Delivered`|`Cancelled`), `orderBy` (`latest`|`oldest`|`priceAsc`|`priceDesc`).
- **Business Logic:** Lists deliveries belonging to `req.customer.id` filtered and sorted as requested.
- **Success:** `200 OK` with delivery array.
- **Errors:** `400` invalid query param; `401` unauthorized; `404` no delivery placed yet.
- **Database:** `delivery`
- **Implementation:** `src/routes/customerDeliveryRoutes.js`, `src/controllers/customerDeliveryController.js`, `src/services/deliveryService.js`

---

## 6. Rider Delivery Operations

### 6.1 List Pending Deliveries

- **Method:** `GET`
- **Endpoint:** `/api/v1/rider/delivery/pending-deliveries`
- **Authentication:** Rider JWT (`verifyRiderToken`)
- **Query Params:** Optional `orderBy` (`latest`|`oldest`|`priceAsc`|`priceDesc`).
- **Success:** `200 OK` with `Pending` deliveries array.
- **Errors:** `400` invalid `orderBy`; `401` unauthorized; `404` no pending deliveries.
- **Database:** `delivery`
- **Implementation:** `src/routes/riderDeliveryRoutes.js`, `src/controllers/riderDeliveryController.js`, `src/services/deliveryService.js`

### 6.2 Accept Delivery

- **Method:** `PATCH`
- **Endpoint:** `/api/v1/rider/delivery/accept-delivery`
- **Authentication:** Rider JWT (`verifyRiderToken`)
- **Request:** `deliveryId` (UUID), `vehicleId` (UUID).
- **Business Logic:** Verifies `vehicleId` belongs to `req.rider.id` and `isApproved === true`, then atomically updates `Pending` delivery to `Accepted` with `riderId` and `vehicleId`.
- **Success:** `200 OK` with accepted delivery.
- **Errors:** `400` validation failed; `401` unauthorized; `403` invalid/unapproved vehicle; `404` delivery not found or already accepted.
- **Database:** `vehicle`, `delivery`
- **Implementation:** `src/routes/riderDeliveryRoutes.js`, `src/controllers/riderDeliveryController.js`, `src/services/deliveryService.js`

### 6.3 Confirm Pickup

- **Method:** `PATCH`
- **Endpoint:** `/api/v1/rider/delivery/confirm-pickup`
- **Authentication:** Rider JWT (`verifyRiderToken`)
- **Request:** `deliveryId` (UUID).
- **Business Logic:** Updates `Accepted` delivery assigned to `req.rider.id` to `In_transit`.
- **Success:** `200 OK` with updated delivery.
- **Errors:** `400` invalid UUID; `401` unauthorized; `403` not assigned to caller or not in `Accepted` state.
- **Database:** `delivery`
- **Implementation:** `src/routes/riderDeliveryRoutes.js`, `src/controllers/riderDeliveryController.js`, `src/services/deliveryService.js`

### 6.4 Mark Delivery Delivered

- **Method:** `PATCH`
- **Endpoint:** `/api/v1/rider/delivery/delivered-product`
- **Authentication:** Rider JWT (`verifyRiderToken`)
- **Request:** `deliveryId` (UUID).
- **Business Logic:** Updates `In_transit` delivery assigned to `req.rider.id` to `Delivered`.
- **Success:** `200 OK` with updated delivery.
- **Errors:** `400` invalid UUID; `401` unauthorized; `404` delivery not found or not in `In_transit` state.
- **Database:** `delivery`
- **Implementation:** `src/routes/riderDeliveryRoutes.js`, `src/controllers/riderDeliveryController.js`, `src/services/deliveryService.js`

### 6.5 Rider Cancel Delivery

- **Method:** `PATCH`
- **Endpoint:** `/api/v1/rider/delivery/cancel-delivery`
- **Authentication:** Rider JWT (`verifyRiderToken`)
- **Request:** `deliveryId` (UUID).
- **Business Logic:** Reverts `Accepted` or `In_transit` delivery assigned to `req.rider.id` back to `Pending`, clearing `riderId = null` and `vehicleId = null`.
- **Success:** `200 OK` with reverted delivery.
- **Errors:** `400` invalid UUID; `401` unauthorized; `403` not found or not assigned to caller.
- **Database:** `delivery`
- **Implementation:** `src/routes/riderDeliveryRoutes.js`, `src/controllers/riderDeliveryController.js`, `src/services/deliveryService.js`

### 6.6 Rider Delivery History

- **Method:** `GET`
- **Endpoint:** `/api/v1/rider/delivery/history`
- **Authentication:** Rider JWT (`verifyRiderToken`)
- **Query Params:** Optional `deliveryStatus`, `orderBy`.
- **Success:** `200 OK` with rider's assigned deliveries.
- **Errors:** `400` invalid query param; `401` unauthorized; `404` no delivery assigned yet.
- **Database:** `delivery`
- **Implementation:** `src/routes/riderDeliveryRoutes.js`, `src/controllers/riderDeliveryController.js`, `src/services/deliveryService.js`

---

## 7. Rider Pricing Rate Cards

### 7.1 Submit / Update Pricing Rate Card

- **Method:** `POST`
- **Endpoint:** `/api/v1/rider/pricing`
- **Authentication:** Rider JWT (`verifyRiderToken`)
- **Request:** Array of 1–4 objects `{ vehicleId (UUID), distanceBracket ("0_3KM"|"3_10KM"|"10_25KM"|"25_PLUS_KM"), baseFee (int >= 0), perKmRate (int >= 0) }`.
- **Business Logic:** Verifies every `vehicleId` belongs to `req.rider.id` and `isApproved === true`, then upserts each `(riderId, vehicleId, distanceBracket)` record in `rider_pricing` (setting `isActive: true`).
- **Success:** `200 OK` with array of upserted rate card records.
- **Errors:** `400` validation failed; `401` unauthorized; `403` vehicle not valid or not approved.
- **Database:** `vehicle`, `rider_pricing`
- **Implementation:** `src/routes/riderPricingRoutes.js`, `src/controllers/pricingController.js`, `src/services/pricingService.js`, `src/validators/pricingValidator.js`

### 7.2 Get Rider Pricing Rate Card

- **Method:** `GET`
- **Endpoint:** `/api/v1/rider/pricing`
- **Authentication:** Rider JWT (`verifyRiderToken`)
- **Query Params:** Optional `vehicleId`.
- **Business Logic:** Returns active `rider_pricing` rows belonging to `req.rider.id` (optionally filtered by `vehicleId`), grouped by `vehicleId` (`{ vehicleId, brackets }`) with brackets sorted in canonical distance order (`0_3KM` → `25_PLUS_KM`).
- **Success:** `200 OK` with array of grouped vehicle rate cards (`[]` if none configured).
- **Errors:** `401` unauthorized.
- **Database:** `rider_pricing`
- **Implementation:** `src/routes/riderPricingRoutes.js`, `src/controllers/pricingController.js`, `src/services/pricingService.js`
