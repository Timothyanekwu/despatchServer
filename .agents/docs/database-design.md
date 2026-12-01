# Database Design — Despatch

## 1. Engine & Tooling

- **Database:** PostgreSQL (18-alpine in Docker; Neon-compatible via SSL `verify-full` normalization).
- **ORM & Migrations:** Drizzle ORM (`src/db.js`) and Drizzle Kit (`drizzle.config.js`).
- **Schema Source of Truth:** `src/models/*.js`
- **Migrations Directory:** `drizzle/` (`0000_medical_nomad.sql` through `0004_furry_scalphunter.sql`)

## 2. PostgreSQL Enums

| Enum Name | Defined In | Values |
|-----------|-----------|--------|
| `vehicleType` | `src/models/vehicleSchema.js` | `BICYCLE`, `BIKE`, `CAR`, `VAN`, `TRUCK`, `TRAILER`, `BUS` |
| `goodsType` | `src/models/vehicleSchema.js` | `GROCERIES`, `FOOD`, `BEVERAGES`, `ELECTRONICS`, `CLOTHING`, `PHARMACEUTICALS`, `DOCUMENT`, `OTHER` |
| `deliveryStatus` | `src/models/deliverySchema.js` | `Pending`, `Accepted`, `In_transit`, `Delivered`, `Cancelled` |
| `productCategory` | `src/models/deliverySchema.js` | `GROCERIES`, `FOOD`, `BEVERAGES`, `ELECTRONICS`, `CLOTHING`, `PHARMACEUTICALS`, `DOCUMENT`, `OTHER` |
| `paymentType` | `src/models/deliverySchema.js` | `ONLINE`, `COD` |
| `pricingMethod` | `src/models/deliverySchema.js` | `ALGORITHM`, `NEGOTIATED`, `MANUAL` |
| `distanceBracket` | `src/models/riderPricingSchema.js` | `0_3KM`, `3_10KM`, `10_25KM`, `25_PLUS_KM` |

## 3. Tables

### 3.1 `customer` (`src/models/customerSchema.js`)

| Column | Type | Constraints |
|--------|------|-------------|
| `id` | `uuid` | PK, `defaultRandom()` |
| `name` | `varchar(255)` | `NOT NULL` |
| `email` | `text` | `NOT NULL`, `UNIQUE` |
| `phone_number` | `varchar(15)` | `NOT NULL` |
| `address` | `text` | `NOT NULL` |
| `password` | `varchar(255)` | `NOT NULL` (bcrypt hash) |
| `created_at` | `timestamp` | `NOT NULL`, `defaultNow()` |

### 3.2 `rider` (`src/models/riderSchema.js`)

| Column | Type | Constraints |
|--------|------|-------------|
| `id` | `uuid` | PK, `defaultRandom()` |
| `name` | `varchar(255)` | `NOT NULL` |
| `email` | `text` | `NOT NULL`, `UNIQUE` |
| `phone_number` | `varchar(15)` | `NOT NULL` |
| `address` | `text` | `NOT NULL` |
| `password` | `varchar(255)` | `NOT NULL` (bcrypt hash) |
| `created_at` | `timestamp` | `NOT NULL`, `defaultNow()` |

- **Relations:** `rider` has many `vehicle` (`riderRelations`).

### 3.3 `vehicle` (`src/models/vehicleSchema.js`)

| Column | Type | Constraints |
|--------|------|-------------|
| `id` | `uuid` | PK, `defaultRandom()` |
| `riderId` | `uuid` | FK → `rider.id` |
| `vehicleType` | `vehicleType` enum | `NOT NULL` |
| `goodsType` | `goodsType` enum | `NOT NULL` |
| `selfie` | `text` | `NOT NULL` |
| `vehicleImage` | `text` | `NOT NULL` |
| `licenseImage` | `text` | `NOT NULL` |
| `plateNumber` | `varchar(255)` | `NOT NULL` (uniqueness checked in service on registration) |
| `vehicleModel` | `varchar(255)` | `NOT NULL` |
| `isApproved` | `boolean` | `NOT NULL`, `default(false)` (service currently sets `true` on signup/registration for MVP) |
| `rejectionReason` | `text` | Nullable |
| `created_at` | `timestamp` | `NOT NULL`, `defaultNow()` |
| `updated_at` | `timestamp` | `NOT NULL`, `defaultNow()` |

- **Relations:** `vehicle` belongs to one `rider` (`vehicleRelations`).

### 3.4 `delivery` (`src/models/deliverySchema.js`)

| Column | Type | Constraints |
|--------|------|-------------|
| `id` | `uuid` | PK, `defaultRandom()` |
| `customerId` | `uuid` | FK → `customer.id` |
| `riderId` | `uuid` | FK → `rider.id` (nullable until accepted; cleared on rider cancel) |
| `vehicleId` | `uuid` | FK → `vehicle.id` (nullable until accepted; cleared on rider cancel) |
| `productName` | `varchar(255)` | `NOT NULL` |
| `productDescription` | `text` | Nullable |
| `productImage` | `text` | `NOT NULL` |
| `productCategory` | `productCategory` enum | `NOT NULL` |
| `senderPhone` | `varchar(15)` | `NOT NULL` |
| `pickupAddress` | `text` | `NOT NULL` |
| `pickupNote` | `text` | Nullable |
| `deliveryStatus` | `deliveryStatus` enum | `NOT NULL` (enforced `"Pending"` on creation) |
| `price` | `integer` | Nullable (kept for backwards compatibility) |
| `estimatedPrice` | `integer` | Nullable |
| `finalPrice` | `integer` | Nullable |
| `pricingMethod` | `pricingMethod` enum | `default("ALGORITHM")` |
| `paymentType` | `paymentType` enum | `NOT NULL` |
| `quantity` | `integer` | `default(1)` |
| `recieverName` | `varchar(255)` | `NOT NULL` |
| `recieverEmail` | `text` | `NOT NULL` |
| `recieverContact` | `varchar(15)` | `NOT NULL` |
| `deliveryAddress` | `text` | `NOT NULL` |
| `pickupLatitude` | `numeric(10, 8)` | `NOT NULL` |
| `pickupLongitude` | `numeric(11, 8)` | `NOT NULL` |
| `deliveryLatitude` | `numeric(10, 8)` | `NOT NULL` |
| `deliveryLongitude` | `numeric(11, 8)` | `NOT NULL` |
| `deliveryNote` | `text` | Nullable |
| `created_at` | `timestamp` | `NOT NULL`, `defaultNow()` |
| `updated_at` | `timestamp` | `NOT NULL`, `defaultNow()` |

*(Note: Column names `recieverName`, `recieverEmail`, `recieverContact` preserve the exact spelling in `src/models/deliverySchema.js`.)*

### 3.5 `rider_pricing` (`src/models/riderPricingSchema.js`)

| Column | Type | Constraints |
|--------|------|-------------|
| `id` | `uuid` | PK, `defaultRandom()` |
| `riderId` | `uuid` | `NOT NULL`, FK → `rider.id` |
| `vehicleId` | `uuid` | `NOT NULL`, FK → `vehicle.id` |
| `distanceBracket` | `distanceBracket` enum | `NOT NULL` |
| `baseFee` | `integer` | `NOT NULL` |
| `perKmRate` | `integer` | `NOT NULL` |
| `isActive` | `boolean` | `NOT NULL`, `default(true)` |
| `created_at` | `timestamp` | `NOT NULL`, `defaultNow()` |
| `updated_at` | `timestamp` | `NOT NULL`, `defaultNow()` |

- **Relations:** `riderPricing` belongs to one `rider` and one `vehicle` (`riderPricingRelations`).

## 4. Migration History (`drizzle/`)

- `0000_medical_nomad.sql` — Initial schema setup
- `0001_even_giant_man.sql` — Vehicle registration schema updates
- `0002_happy_smasher.sql` — Customer setup
- `0003_brainy_ozymandias.sql` — Delivery schema & enums
- `0004_furry_scalphunter.sql` — `rider_pricing`, `distanceBracket`, `pricingMethod`, and delivery pricing/coordinate columns
