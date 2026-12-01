# Feature: Authentication and Rider Vehicle Onboarding

**Status:** Completed (MVP)

## 1. Purpose

Enable independent **Customers** and **Riders** to register and authenticate with strictly segregated credentials and JWT secrets, and allow authenticated riders to register and list their delivery vehicles.

## 2. Scope

### Included

- Customer signup and login (`POST /api/v1/auth/customer/signup`, `POST /api/v1/auth/customer/login`).
- Rider signup and login (`POST /api/v1/auth/rider/signup`, `POST /api/v1/auth/rider/login`).
- Segregated JWT authentication middleware (`verifyCustomerToken`, `verifyRiderToken`).
- Rider vehicle registration (`POST /api/v1/vehicle/register`) and listing (`GET /api/v1/rider/delivery/get-vehicles`).

### Excluded

- Email verification, password reset, and refresh token rotation.
- Admin dashboard for manual vehicle approval/rejection (`isApproved` currently defaults to `true` on registration in `vehicleRegistService.js`).
- Binary image uploads (currently accepts URL/string references for `selfie`, `vehicleImage`, `licenseImage`).

## 3. Actors

- **Customer**
- **Rider**

## 4. Preconditions

- `CUSTOMER_JWT_SECRET`, `CUSTOMER_JWT_EXPIRES_IN`, `RIDER_JWT_SECRET`, `RIDER_JWT_EXPIRES_IN`, and `DATABASE_URL` are configured in the environment.

## 5. Business Rules

1. **[Confirmed]** Customer and Rider accounts live in separate tables (`customer`, `rider`) and use separate JWT signing secrets.
2. **[Confirmed]** Signup requires `name` (min 3), valid `email`, numeric `phoneNumber` (min 11 digits), `address` (min 3), and strong `password` (min 8 chars with uppercase, lowercase, digit, and one of `!@#$%^&*`).
3. **[Confirmed]** Duplicate emails within the same role table return `409 Conflict` (`"Email already exists"`). The same email can exist independently in `customer` and `rider`.
4. **[Confirmed]** Passwords are hashed with `bcrypt` (10 salt rounds) and are never returned in API responses.
5. **[Confirmed]** Invalid login email or password returns `401 Unauthorized` (`"Invalid email or password"`) without revealing which field failed.
6. **[Confirmed]** Vehicle registration requires `verifyRiderToken`; `riderId` is derived from `req.rider.id`.
9. **[Confirmed]** Each rider can register a maximum of **4 vehicles** (`400 Bad Request` if exceeded).
10. **[Confirmed]** Duplicate `plateNumber` returns `409 Conflict` (`"This vehicle already exists"`).
11. **[Confirmed — MVP]** Registered vehicles are created with `isApproved: true` so riders can immediately accept deliveries and submit pricing rate cards.

## 6. Implemented Behavior

### 6.1 Customer & Rider Signup / Login

- Validates payload with `signupValidator` or `loginValidator` (`src/validators/authValidator.js`).
- Checks uniqueness / verifies bcrypt password in `src/services/authService.js`.
- Signs JWT `{ id }` with role-specific secret and expiry (`7d` in env).
- Returns `{ success: true, message, data: { data: { name, email, phoneNumber, address }, token } }`.

### 6.2 Vehicle Registration & Listing

- `POST /api/v1/vehicle/register` validates `vehicleValidator` (`vehicleType`, `goodsType`, `selfie`, `vehicleImage`, `licenseImage`, `plateNumber`, `vehicleModel`).
- Checks duplicate `plateNumber` and inserts into `vehicle` with `riderId: req.rider.id` and `isApproved: true`.
- `GET /api/v1/rider/delivery/get-vehicles` returns all vehicles belonging to `req.rider.id` (or `404` if none exist).

## 7. Implemented Endpoints

| Method | Endpoint                              | Auth               | Controller                      |
| ------ | ------------------------------------- | ------------------ | ------------------------------- |
| `POST` | `/api/v1/auth/customer/signup`        | Public             | `customerSignupController`      |
| `POST` | `/api/v1/auth/customer/login`         | Public             | `customerLoginController`       |
| `POST` | `/api/v1/auth/rider/signup`           | Public             | `riderSignupController`         |
| `POST` | `/api/v1/auth/rider/login`            | Public             | `riderLoginController`          |
| `POST` | `/api/v1/vehicle/register`            | `verifyRiderToken` | `vehicleRegistrationController` |
| `GET`  | `/api/v1/rider/delivery/get-vehicles` | `verifyRiderToken` | `getVehicles`                   |

## 8. Database Implications

- Tables: `customer`, `rider`, `vehicle`.
- Enums: `vehicleType`, `goodsType`.
- Migrations: `0000_medical_nomad.sql`, `0001_even_giant_man.sql`, `0002_happy_smasher.sql`.

## 9. Security Considerations

- Cross-role JWT isolation enforced via separate `CUSTOMER_JWT_SECRET` and `RIDER_JWT_SECRET`.
- Password hashes stripped from all auth responses.
- `riderId` on vehicles is always read from verified JWT (`req.rider.id`), never from `req.body`.

## 10. Acceptance Criteria

- [x] Customers and Riders can sign up and log in independently.
- [x] Customer tokens are rejected on Rider routes and vice versa.
- [x] Duplicate emails return `409`; bad credentials return `401`; bad payloads return `400`.
- [x] Authenticated riders can register vehicles with unique plate numbers and retrieve their vehicle list.
