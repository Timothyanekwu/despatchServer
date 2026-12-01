# Architecture

## Architectural Style

Modular monolith Express API using native ECMAScript Modules (`"type": "module"`).

## Directory Structure

```text
server.js                  # Express bootstrap, middleware, route mounting, DB connect
src/
├── db.js                  # PostgreSQL Pool (SSL normalized) & Drizzle instance
├── config/
│   └── db.js              # connectDB() startup health check
├── models/                # Drizzle PostgreSQL schemas, enums, and relations
│   ├── customerSchema.js
│   ├── riderSchema.js
│   ├── vehicleSchema.js
│   ├── deliverySchema.js
│   └── riderPricingSchema.js
├── validators/            # Zod v4 request/query validation schemas
├── middlewares/           # verifyCustomerToken, verifyRiderToken, notFound, errorHandler
├── routes/                # Express routers per domain
├── controllers/           # Request validation, service calls, HTTP JSON responses
├── services/              # Business logic, ownership checks, Drizzle queries
└── utils/                 # AppError, distance.js (OSRM/Haversine), geocode.js (Nominatim)
drizzle/                   # Version-controlled SQL migrations & snapshots
docs/                      # External-facing integration docs (RIDER_API.md)
```

## Request Lifecycle

```text
HTTP Request
  → Global Middleware (cors, express.json, express.urlencoded, request logger)
  → Route Mounting (/api/v1/...)
  → Role Auth Middleware (verifyCustomerToken or verifyRiderToken, where protected)
  → Controller (Zod safeParse -> calls Service -> formats JSON response)
  → Service (Business rules, ownership/state checks, Drizzle ORM queries)
  → Catch-all (notFound -> errorHandler)
```

## Route Mounts (`server.js`)

| Mount Prefix | Router | Protection |
|--------------|--------|------------|
| `/api/v1` | `src/routes/index.js` | Public (`GET /`) |
| `/api/v1/auth/rider` | `src/routes/riderAuthRoutes.js` | Public |
| `/api/v1/auth/customer` | `src/routes/customerAuthRoutes.js` | Public |
| `/api/v1/vehicle` | `src/routes/vehicleRegistRoutes.js` | `verifyRiderToken` |
| `/api/v1/customer/delivery` | `src/routes/customerDeliveryRoutes.js` | `verifyCustomerToken` |
| `/api/v1/rider/delivery` | `src/routes/riderDeliveryRoutes.js` | `verifyRiderToken` |
| `/api/v1/rider/pricing` | `src/routes/riderPricingRoutes.js` | `verifyRiderToken` |

## Cross-Cutting Concerns

- **Authentication:** Two completely segregated JWT schemes (`CUSTOMER_JWT_SECRET` vs `RIDER_JWT_SECRET`).
- **Error Handling:** Services throw `AppError(message, statusCode)`; controllers catch and return `{ success: false, message, error }`; unmatched routes hit `notFound` and uncaught errors hit `errorHandler`.
- **Resilient Distance Routing:** `calculateDistance()` queries OSRM with a 2-second `AbortController` timeout and falls back silently to Haversine × `1.3` urban road factor.
