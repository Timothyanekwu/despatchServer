# API Conventions

## Base URL & Versioning

All API routes are mounted under `/api/v1`:

- `GET /api/v1` — Health/root check
- `/api/v1/auth/customer/*` — Customer authentication
- `/api/v1/auth/rider/*` — Rider authentication
- `/api/v1/vehicle/*` — Vehicle registration (Rider auth)
- `/api/v1/customer/delivery/*` — Customer deliveries & price estimates (Customer auth)
- `/api/v1/rider/delivery/*` — Rider deliveries & vehicle list (Rider auth)
- `/api/v1/rider/pricing/*` — Rider pricing rate cards (Rider auth)

## Authentication

Protected routes expect a Bearer JWT in the `Authorization` header:

```http
Authorization: Bearer <token>
```

- Customer routes require a token signed with `CUSTOMER_JWT_SECRET` (`verifyCustomerToken`).
- Rider routes require a token signed with `RIDER_JWT_SECRET` (`verifyRiderToken`).

## Response Envelopes

### Standard Success Response

```json
{
  "success": true,
  "message": "Human readable message",
  "data": {}
}
```

*(Note: Auth signup/login controllers spread `{ data, token }` inside `data` — i.e., `data: { data: { ...user }, token }`.)*

### Standard Validation & Application Error Response

```json
{
  "success": false,
  "message": "Validation Failed",
  "error": "Specific error message"
}
```

For `AppError` thrown in services:
- `statusCode` is `400`, `401`, `403`, `404`, or `409`.
- `message` and `error` both carry `error.message` when `error.statusCode` is set; unhandled exceptions return `500` with `message: "Internal Server Error"`.

### Auth Middleware Error Response (`verifyCustomerToken` / `verifyRiderToken`)

Currently returns `401` with:

```json
{
  "message": "Unauthorized"
}
```

or `"Unauthorized - No token provided"`.

### 404 Catch-All (`notFound` middleware)

```json
{
  "success": false,
  "message": "Route not found: <METHOD> <URL>"
}
```

## Sorting Query Parameter (`orderBy`)

Supported on `GET /api/v1/rider/delivery/pending-deliveries`, `GET /api/v1/rider/delivery/history`, and `GET /api/v1/customer/delivery/history`:
- `latest` (default — newest `created_at` first)
- `oldest` (oldest `created_at` first)
- `priceAsc` (lowest price first: `estimatedPrice` on pending deliveries, `finalPrice` on histories)
- `priceDesc` (highest price first)
