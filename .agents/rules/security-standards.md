# Security Standards

## 1. Untrusted Input & Server-Side Authority

- Treat every request body, query parameter, URL parameter, header, and image URL as untrusted.
- Validate all inputs with Zod (`src/validators/`) before passing data to services.
- Never trust client-supplied `customerId`, `riderId`, or `deliveryStatus` on creation/state mutations:
  - Derive `customerId` strictly from `req.customer.id` (`verifyCustomerToken`).
  - Derive `riderId` strictly from `req.rider.id` (`verifyRiderToken`).
  - Enforce `deliveryStatus: "Pending"` server-side on delivery creation.
- Enforce resource ownership in the service/database layer:
  - Vehicle acceptance (`acceptDelivery`) and pricing rate-card submission (`upsertRiderPricing`) must verify the vehicle belongs to `req.rider.id` and `isApproved === true`.
  - Delivery mutations (`confirmPickup`, `deliveredProduct`, `riderCancelDelivery`, `customerCancelDelivery`) must scope SQL updates to the authenticated `riderId` or `customerId` and the valid source status(es).

## 2. Role & JWT Isolation

- Customer and Rider authentication are strictly segregated:
  - **Customer tokens:** signed and verified with `CUSTOMER_JWT_SECRET` (`CUSTOMER_JWT_EXPIRES_IN`) via `verifyCustomerToken` (`req.customer`).
  - **Rider tokens:** signed and verified with `RIDER_JWT_SECRET` (`RIDER_JWT_EXPIRES_IN`) via `verifyRiderToken` (`req.rider`).
- Never share the same signing secret between Customer and Rider tokens. A customer token must never pass `verifyRiderToken` and vice versa.

## 3. Password & Secret Hygiene

- Hash passwords with `bcrypt` (`saltRounds >= 10`); never store or return plaintext passwords or password hashes in API responses.
- Keep secrets in `.env` / `.env.docker` (both gitignored and dockerignored). Never commit real secrets, tokens, or connection strings.
- Return generic `401` messages (`"Invalid email or password"`) on login failures to prevent account enumeration.
- Never log passwords, JWTs, or database URLs.

## 4. Known Hardening Gaps (Do Not Regress, Improve When Scoped)

- Rate limiting is not yet implemented on auth endpoints (`/signup`, `/login`).
- `vehicleRegistrationService` currently sets `isApproved: true` by default for MVP convenience; an admin approval workflow is not yet built.
- `createDelivery` currently falls back to client-supplied `estimatedPrice || price` if present; tighten this if/when server-authoritative pricing or negotiation is enforced.
