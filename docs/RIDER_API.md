# Rider API Documentation

This document describes the rider-facing API endpoints currently exposed by the Despatch backend, plus a recommended frontend workflow for integrating the rider app.

Base URL:

```text
http://localhost:5000/api/v1
```

Use the deployed backend origin in production.

## General Integration Rules

All endpoints accept and return JSON.

```http
Content-Type: application/json
```

Protected rider endpoints require a rider JWT:

```http
Authorization: Bearer <rider_token>
```

The rider token is returned by rider signup and login. The token payload contains the rider id internally, so the frontend should not send `riderId` for protected rider actions.

Most successful responses follow this envelope:

```json
{
  "success": true,
  "message": "Human readable message",
  "data": {}
}
```

Most validation and application errors follow this envelope:

```json
{
  "success": false,
  "message": "Validation Failed",
  "error": "Specific error message"
}
```

Auth middleware errors currently return a shorter shape:

```json
{
  "message": "Unauthorized"
}
```

## Shared Enums

Vehicle types:

```ts
type VehicleType =
  | "BICYCLE"
  | "BIKE"
  | "CAR"
  | "VAN"
  | "TRUCK"
  | "TRAILER"
  | "BUS";
```

Goods and product categories:

```ts
type GoodsType =
  | "GROCERIES"
  | "FOOD"
  | "BEVERAGES"
  | "ELECTRONICS"
  | "CLOTHING"
  | "PHARMACEUTICALS"
  | "DOCUMENT"
  | "OTHER";
```

Delivery statuses:

```ts
type DeliveryStatus =
  | "Pending"
  | "Accepted"
  | "In_transit"
  | "Delivered"
  | "Cancelled";
```

Sort options:

```ts
type OrderBy = "priceAsc" | "priceDesc" | "latest" | "oldest";
```

Pricing distance brackets:

```ts
type DistanceBracket = "0_3KM" | "3_10KM" | "10_25KM" | "25_PLUS_KM";
```

## Important Frontend Notes

- Use `recieverName`, `recieverEmail`, and `recieverContact` exactly as returned by the API. The current backend uses this spelling.
- Image fields are plain strings. The backend does not currently handle multipart upload on these endpoints. Send an already-hosted image URL, base64 string, or whatever image-string convention the product team chooses.
- Auth signup/login and vehicle registration return nested payloads as `data.data`. Normalize this in the frontend API client.
- Delivery action endpoints return the updated delivery object directly as `data`.
- Rider cancellation does not set a delivery to `Cancelled`. It releases the job back to `Pending` and clears `riderId` and `vehicleId`.
- Pricing values are integers. The pricing service currently treats defaults as whole NGN, but one validator comment mentions smallest currency unit. Frontend should confirm the final money display convention before converting values.

## Endpoint Summary

| Method | Path                                 | Auth | Purpose                               |
| ------ | ------------------------------------ | ---- | ------------------------------------- |
| POST   | `/auth/rider/signup`                 | No   | Create rider account                  |
| POST   | `/auth/rider/login`                  | No   | Login rider                           |
| POST   | `/vehicle/register`                  | Yes  | Register rider vehicle                |
| GET    | `/rider/delivery/get-vehicles`       | Yes  | Get rider vehicles                    |
| GET    | `/rider/delivery/pending-deliveries` | Yes  | Browse available pending deliveries   |
| PATCH  | `/rider/delivery/accept-delivery`    | Yes  | Accept a pending delivery             |
| PATCH  | `/rider/delivery/confirm-pickup`     | Yes  | Mark accepted delivery as picked up   |
| PATCH  | `/rider/delivery/delivered-product`  | Yes  | Mark in-transit delivery as delivered |
| PATCH  | `/rider/delivery/cancel-delivery`    | Yes  | Release rider's assigned delivery     |
| GET    | `/rider/delivery/history`            | Yes  | Get rider assigned delivery history   |
| POST   | `/rider/pricing`                     | Yes  | Create or update rider rate card      |
| GET    | `/rider/pricing`                     | Yes  | Get rider rate card                   |

## Data Shapes

### Rider Auth Data

```ts
interface RiderAuthData {
  name: string;
  email: string;
  phoneNumber: string;
  address: string;
}

interface RiderAuthResponseData {
  data: RiderAuthData;
  token: string;
}
```

### Vehicle

`GET /rider/delivery/get-vehicles` returns full vehicle rows:

```ts
interface Vehicle {
  id: string;
  riderId: string;
  vehicleType: VehicleType;
  goodsType: GoodsType;
  selfie: string;
  vehicleImage: string;
  licenseImage: string;
  plateNumber: string;
  vehicleModel: string;
  isApproved: boolean;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
}
```

`POST /vehicle/register` currently returns a smaller nested vehicle object:

```ts
interface RegisteredVehicleData {
  vehicleType: VehicleType;
  goodsType: GoodsType;
  selfie: string;
  vehicleImage: string;
  licenseImage: string;
  plateNumber: string;
  vehicleModel: string;
  isApproved: boolean;
}
```

### Delivery

```ts
interface Delivery {
  id: string;
  customerId: string | null;
  riderId: string | null;
  vehicleId: string | null;
  productName: string;
  productDescription: string | null;
  productImage: string;
  productCategory: GoodsType;
  senderPhone: string;
  pickupAddress: string;
  pickupNote: string | null;
  deliveryStatus: DeliveryStatus;
  price: number | null;
  estimatedPrice: number | null;
  finalPrice: number | null;
  pricingMethod: "ALGORITHM" | "NEGOTIATED" | "MANUAL" | null;
  paymentType: "ONLINE" | "COD";
  quantity: number;
  recieverName: string;
  recieverEmail: string;
  recieverContact: string;
  deliveryAddress: string;
  pickupLatitude: string;
  pickupLongitude: string;
  deliveryLatitude: string;
  deliveryLongitude: string;
  deliveryNote: string | null;
  createdAt: string;
  updatedAt: string;
}
```

Coordinates are stored as numeric values in PostgreSQL and are commonly returned as strings by the database driver. Convert them to numbers in the frontend only when doing map or distance work.

### Rider Pricing

```ts
interface RiderPricing {
  id: string;
  riderId: string;
  vehicleId: string;
  distanceBracket: DistanceBracket;
  baseFee: number;
  perKmRate: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
```

## Auth Endpoints

### Sign Up Rider

```http
POST /api/v1/auth/rider/signup
```

Creates a rider account and returns a rider JWT.

Request body:

```json
{
  "name": "Ada Rider",
  "email": "ada@example.com",
  "password": "Password1!",
  "phoneNumber": "08012345678",
  "address": "12 Example Street, Lagos"
}
```

Validation:

- `name`: minimum 3 characters.
- `email`: valid email address.
- `phoneNumber`: minimum 11 digits, digits only.
- `address`: minimum 3 characters.
- `password`: minimum 8 characters, at least one uppercase letter, one lowercase letter, one digit, and one of `!@#$%^&*`.

Success response: `201 Created`

```json
{
  "success": true,
  "message": "Rider signed up successfully",
  "data": {
    "data": {
      "name": "Ada Rider",
      "email": "ada@example.com",
      "phoneNumber": "08012345678",
      "address": "12 Example Street, Lagos"
    },
    "token": "<jwt>"
  }
}
```

Possible errors:

- `400`: validation failed.
- `409`: email already exists.
- `500`: internal server error.

### Login Rider

```http
POST /api/v1/auth/rider/login
```

Logs a rider in and returns a rider JWT.

Request body:

```json
{
  "email": "ada@example.com",
  "password": "Password1!"
}
```

Validation:

- `email`: valid email address.
- `password`: minimum 8 characters.

Success response: `200 OK`

```json
{
  "success": true,
  "message": "Rider logged in successfully",
  "data": {
    "data": {
      "name": "Ada Rider",
      "email": "ada@example.com",
      "phoneNumber": "08012345678",
      "address": "12 Example Street, Lagos"
    },
    "token": "<jwt>"
  }
}
```

Possible errors:

- `400`: validation failed.
- `401`: invalid email or password.
- `500`: internal server error.

## Vehicle Endpoints

### Register Vehicle

```http
POST /api/v1/vehicle/register
Authorization: Bearer <rider_token>
```

Registers a vehicle for the authenticated rider.

Request body:

```json
{
  "vehicleType": "BIKE",
  "goodsType": "FOOD",
  "selfie": "https://cdn.example.com/riders/ada-selfie.jpg",
  "vehicleImage": "https://cdn.example.com/vehicles/bike.jpg",
  "licenseImage": "https://cdn.example.com/licenses/ada-license.jpg",
  "plateNumber": "ABC-123XY",
  "vehicleModel": "Honda Ace 110"
}
```

Validation:

- `vehicleType`: one of the vehicle types.
- `goodsType`: one of the goods types.
- `selfie`, `vehicleImage`, `licenseImage`, `plateNumber`, `vehicleModel`: required non-empty strings.

Success response: `201 Created`

```json
{
  "success": true,
  "message": "Vehicle registered successfully",
  "data": {
    "data": {
      "vehicleType": "BIKE",
      "goodsType": "FOOD",
      "selfie": "https://cdn.example.com/riders/ada-selfie.jpg",
      "vehicleImage": "https://cdn.example.com/vehicles/bike.jpg",
      "licenseImage": "https://cdn.example.com/licenses/ada-license.jpg",
      "plateNumber": "ABC-123XY",
      "vehicleModel": "Honda Ace 110",
      "isApproved": true
    }
  }
}
```

Possible errors:

- `400`: validation failed, or rider already has the maximum of 4 registered vehicles.
- `401`: missing or invalid token.
- `404`: rider not found.
- `409`: vehicle with the same plate number already exists.
- `500`: internal server error.

Implementation note: the backend currently sets `isApproved: true` when a vehicle is registered. The frontend should still read `isApproved` from the API instead of assuming approval, because this may change when admin review is added.

### Get My Vehicles

```http
GET /api/v1/rider/delivery/get-vehicles
Authorization: Bearer <rider_token>
```

Returns all vehicles registered by the authenticated rider.

Success response: `200 OK`

```json
{
  "success": true,
  "message": "Vehicles retrieved successfully",
  "data": [
    {
      "id": "f67c8d48-7e7e-4a94-8f21-c8e5dcb727f8",
      "riderId": "146bdcf7-5d8f-49ef-a6d3-9d8efa3fcae0",
      "vehicleType": "BIKE",
      "goodsType": "FOOD",
      "selfie": "https://cdn.example.com/riders/ada-selfie.jpg",
      "vehicleImage": "https://cdn.example.com/vehicles/bike.jpg",
      "licenseImage": "https://cdn.example.com/licenses/ada-license.jpg",
      "plateNumber": "ABC-123XY",
      "vehicleModel": "Honda Ace 110",
      "isApproved": true,
      "rejectionReason": null,
      "createdAt": "2026-10-14T10:00:00.000Z",
      "updatedAt": "2026-10-14T10:00:00.000Z"
    }
  ]
}
```

Possible errors:

- `401`: missing or invalid token.
- `404`: no vehicles found.
- `500`: internal server error.

Frontend behavior:

- Treat `404` with message `No vehicles found` as an empty vehicle state, not a fatal app crash.
- Only use vehicles with `isApproved: true` when accepting deliveries or submitting rider pricing.

## Delivery Endpoints

### Get Pending Deliveries

```http
GET /api/v1/rider/delivery/pending-deliveries?orderBy=latest
Authorization: Bearer <rider_token>
```

Returns deliveries that are available for riders to accept. These are deliveries with `deliveryStatus: "Pending"`.

Query parameters:

| Name      | Required | Values                                      | Default  |
| --------- | -------- | ------------------------------------------- | -------- |
| `orderBy` | No       | `priceAsc`, `priceDesc`, `latest`, `oldest` | `latest` |

Success response: `200 OK`

```json
{
  "success": true,
  "message": "Pending deliveries retrieved successfully",
  "data": [
    {
      "id": "d35347fb-23dd-44d5-88dd-7b56961b4bd8",
      "customerId": "47bdfeb4-cf5e-4f64-bd8a-1125555f3b94",
      "riderId": null,
      "vehicleId": null,
      "productName": "Office documents",
      "productDescription": "Sealed envelope",
      "productImage": "https://cdn.example.com/products/document.jpg",
      "productCategory": "DOCUMENT",
      "senderPhone": "08012345678",
      "pickupAddress": "Ikeja City Mall, Lagos",
      "pickupNote": "Call on arrival",
      "deliveryStatus": "Pending",
      "price": null,
      "estimatedPrice": 2500,
      "finalPrice": 2500,
      "pricingMethod": "ALGORITHM",
      "paymentType": "ONLINE",
      "quantity": 1,
      "recieverName": "Tola Receiver",
      "recieverEmail": "tola@example.com",
      "recieverContact": "08087654321",
      "deliveryAddress": "Lekki Phase 1, Lagos",
      "pickupLatitude": "6.60183800",
      "pickupLongitude": "3.35148600",
      "deliveryLatitude": "6.44780900",
      "deliveryLongitude": "3.47234900",
      "deliveryNote": "Deliver to reception",
      "createdAt": "2026-10-14T10:00:00.000Z",
      "updatedAt": "2026-10-14T10:00:00.000Z"
    }
  ]
}
```

Possible errors:

- `400`: invalid `orderBy`.
- `401`: missing or invalid token.
- `404`: no pending deliveries.
- `500`: internal server error.

Frontend behavior:

- Treat `404` with message `No pending deliveries` as an empty list.
- Refresh this list after accepting a delivery, after cancelling an assigned delivery, and when the rider manually pulls to refresh.
- There is no pagination yet, so be prepared to add pagination in the client API layer later without changing screen components heavily.

### Accept Delivery

```http
PATCH /api/v1/rider/delivery/accept-delivery
Authorization: Bearer <rider_token>
```

Assigns a pending delivery to the authenticated rider and selected approved vehicle.

Request body:

```json
{
  "deliveryId": "d35347fb-23dd-44d5-88dd-7b56961b4bd8",
  "vehicleId": "f67c8d48-7e7e-4a94-8f21-c8e5dcb727f8"
}
```

Validation:

- `deliveryId`: valid UUID.
- `vehicleId`: valid UUID.
- The vehicle must belong to the authenticated rider.
- The vehicle must be approved.
- The delivery must still be `Pending`.

Success response: `200 OK`

```json
{
  "success": true,
  "message": "Delivery accepted successfully",
  "data": {
    "id": "d35347fb-23dd-44d5-88dd-7b56961b4bd8",
    "riderId": "146bdcf7-5d8f-49ef-a6d3-9d8efa3fcae0",
    "vehicleId": "f67c8d48-7e7e-4a94-8f21-c8e5dcb727f8",
    "deliveryStatus": "Accepted"
  }
}
```

The real response contains the full delivery row. The snippet above shows the fields that matter most for state management.

Possible errors:

- `400`: validation failed.
- `401`: missing or invalid token.
- `403`: invalid or unapproved vehicle selected.
- `404`: delivery not found or already accepted.
- `500`: internal server error.

Frontend behavior:

- Disable the accept button while the request is in flight.
- If the API returns `404`, another rider may have accepted the job first. Remove it from the pending list and show a friendly "job no longer available" message.
- After success, navigate to the active delivery detail screen.

### Confirm Pickup

```http
PATCH /api/v1/rider/delivery/confirm-pickup
Authorization: Bearer <rider_token>
```

Marks an accepted delivery as picked up and in transit.

Request body:

```json
{
  "deliveryId": "d35347fb-23dd-44d5-88dd-7b56961b4bd8"
}
```

Validation:

- `deliveryId`: valid UUID.
- Delivery must be assigned to the authenticated rider.
- Delivery must currently be `Accepted`.

Success response: `200 OK`

```json
{
  "success": true,
  "message": "Delivery pickup confirmed successfully",
  "data": {
    "id": "d35347fb-23dd-44d5-88dd-7b56961b4bd8",
    "deliveryStatus": "In_transit"
  }
}
```

The real response contains the full delivery row.

Possible errors:

- `400`: validation failed.
- `401`: missing or invalid token.
- `403`: delivery not assigned to this rider or not in accepted state.
- `500`: internal server error.

Frontend behavior:

- Only show this action when `deliveryStatus === "Accepted"`.
- After success, update the local delivery status to `In_transit`.

### Mark Delivered

```http
PATCH /api/v1/rider/delivery/delivered-product
Authorization: Bearer <rider_token>
```

Marks an in-transit delivery as delivered.

Request body:

```json
{
  "deliveryId": "d35347fb-23dd-44d5-88dd-7b56961b4bd8"
}
```

Validation:

- `deliveryId`: valid UUID.
- Delivery must be assigned to the authenticated rider.
- Delivery must currently be `In_transit`.

Success response: `200 OK`

```json
{
  "success": true,
  "message": "Delivery delivered successfully",
  "data": {
    "id": "d35347fb-23dd-44d5-88dd-7b56961b4bd8",
    "deliveryStatus": "Delivered"
  }
}
```

The real response contains the full delivery row.

Possible errors:

- `400`: validation failed.
- `401`: missing or invalid token.
- `404`: delivery not found or already delivered.
- `500`: internal server error.

Frontend behavior:

- Only show this action when `deliveryStatus === "In_transit"`.
- After success, move the job out of active jobs and into delivered/history.

### Cancel Assigned Delivery

```http
PATCH /api/v1/rider/delivery/cancel-delivery
Authorization: Bearer <rider_token>
```

Releases the rider from an accepted or in-transit delivery. The delivery is returned to the pending pool.

Request body:

```json
{
  "deliveryId": "d35347fb-23dd-44d5-88dd-7b56961b4bd8"
}
```

Validation:

- `deliveryId`: valid UUID.
- Delivery must be assigned to the authenticated rider.
- Delivery must currently be `Accepted` or `In_transit`.

Success response: `200 OK`

```json
{
  "success": true,
  "message": "Delivery cancelled successfully",
  "data": {
    "id": "d35347fb-23dd-44d5-88dd-7b56961b4bd8",
    "riderId": null,
    "vehicleId": null,
    "deliveryStatus": "Pending"
  }
}
```

The real response contains the full delivery row.

Possible errors:

- `400`: validation failed.
- `401`: missing or invalid token.
- `403`: delivery not found or not assigned to this rider.
- `500`: internal server error.

Frontend behavior:

- Use copy such as "Release delivery" or "Cancel assignment" if you want the UI to be precise. Backend message says cancelled, but backend status becomes `Pending`.
- After success, remove the job from the rider's active screen and optionally refresh pending deliveries.

### Get Rider History

```http
GET /api/v1/rider/delivery/history?deliveryStatus=Delivered&orderBy=latest
Authorization: Bearer <rider_token>
```

Returns deliveries assigned to the authenticated rider.

Query parameters:

| Name             | Required | Values                                                        | Default  |
| ---------------- | -------- | ------------------------------------------------------------- | -------- |
| `deliveryStatus` | No       | `Pending`, `Accepted`, `In_transit`, `Delivered`, `Cancelled` | none     |
| `orderBy`        | No       | `priceAsc`, `priceDesc`, `latest`, `oldest`                   | `latest` |

Success response: `200 OK`

```json
{
  "success": true,
  "message": "Rider history retrieved successfully",
  "data": [
    {
      "id": "d35347fb-23dd-44d5-88dd-7b56961b4bd8",
      "riderId": "146bdcf7-5d8f-49ef-a6d3-9d8efa3fcae0",
      "vehicleId": "f67c8d48-7e7e-4a94-8f21-c8e5dcb727f8",
      "deliveryStatus": "Delivered"
    }
  ]
}
```

The real response contains full delivery rows.

Possible errors:

- `400`: invalid `deliveryStatus` or `orderBy`.
- `401`: missing or invalid token.
- `404`: no delivery assigned yet.
- `500`: internal server error.

Frontend behavior:

- Treat `404` with message `No delivery assigned yet` as an empty history state.
- Use `deliveryStatus=Accepted` and `deliveryStatus=In_transit` to reconstruct active jobs after app restart.

## Pricing Endpoints

### Submit or Update Rider Pricing

```http
POST /api/v1/rider/pricing
Authorization: Bearer <rider_token>
```

Creates or updates a rider's pricing rate card. Entries are upserted by rider, vehicle, and distance bracket.

Request body:

```json
[
  {
    "vehicleId": "f67c8d48-7e7e-4a94-8f21-c8e5dcb727f8",
    "distanceBracket": "0_3KM",
    "baseFee": 1000,
    "perKmRate": 150
  },
  {
    "vehicleId": "f67c8d48-7e7e-4a94-8f21-c8e5dcb727f8",
    "distanceBracket": "3_10KM",
    "baseFee": 1200,
    "perKmRate": 250
  },
  {
    "vehicleId": "f67c8d48-7e7e-4a94-8f21-c8e5dcb727f8",
    "distanceBracket": "10_25KM",
    "baseFee": 2500,
    "perKmRate": 300
  },
  {
    "vehicleId": "f67c8d48-7e7e-4a94-8f21-c8e5dcb727f8",
    "distanceBracket": "25_PLUS_KM",
    "baseFee": 3500,
    "perKmRate": 250
  }
]
```

Validation:

- Body must be an array.
- Minimum 1 entry.
- Maximum 4 entries.
- `vehicleId`: valid UUID.
- `distanceBracket`: one of `0_3KM`, `3_10KM`, `10_25KM`, `25_PLUS_KM`.
- `baseFee`: integer, zero or greater.
- `perKmRate`: integer, zero or greater.
- Every vehicle must belong to the authenticated rider.
- Every vehicle must be approved.

Success response: `200 OK`

```json
{
  "success": true,
  "message": "Pricing updated successfully",
  "data": [
    {
      "id": "36928f81-2083-4cae-b900-05e0717ffef3",
      "riderId": "146bdcf7-5d8f-49ef-a6d3-9d8efa3fcae0",
      "vehicleId": "f67c8d48-7e7e-4a94-8f21-c8e5dcb727f8",
      "distanceBracket": "0_3KM",
      "baseFee": 1000,
      "perKmRate": 150,
      "isActive": true,
      "createdAt": "2026-10-14T10:00:00.000Z",
      "updatedAt": "2026-10-14T10:00:00.000Z"
    }
  ]
}
```

Possible errors:

- `400`: validation failed.
- `401`: missing or invalid token.
- `403`: vehicle is not valid, not owned by this rider, or not approved.
- `500`: internal server error.

Frontend behavior:

- Prefer sending all four brackets for a selected vehicle from the pricing form.
- Keep one editable pricing form per approved vehicle.
- When editing existing pricing, call `GET /rider/pricing?vehicleId=<vehicleId>` first and prefill known brackets.
- The backend allows fewer than four entries, but a complete frontend experience should guide riders to fill all four brackets.

### Get Rider Pricing

```http
GET /api/v1/rider/pricing?vehicleId=f67c8d48-7e7e-4a94-8f21-c8e5dcb727f8
Authorization: Bearer <rider_token>
```

Returns active pricing entries for the authenticated rider, grouped by `vehicleId` with brackets sorted in ascending distance order (`0_3KM`, `3_10KM`, `10_25KM`, `25_PLUS_KM`). If `vehicleId` is omitted, returns rate cards for all of the rider's vehicles.

Query parameters:

| Name        | Required | Values             |
| ----------- | -------- | ------------------ |
| `vehicleId` | No       | Valid vehicle UUID |

Success response: `200 OK`

```json
{
  "success": true,
  "message": "Pricing retrieved successfully",
  "data": [
    {
      "vehicleId": "f67c8d48-7e7e-4a94-8f21-c8e5dcb727f8",
      "brackets": [
        {
          "id": "36928f81-2083-4cae-b900-05e0717ffef3",
          "riderId": "146bdcf7-5d8f-49ef-a6d3-9d8efa3fcae0",
          "vehicleId": "f67c8d48-7e7e-4a94-8f21-c8e5dcb727f8",
          "distanceBracket": "0_3KM",
          "baseFee": 1000,
          "perKmRate": 150,
          "isActive": true,
          "createdAt": "2026-10-14T10:00:00.000Z",
          "updatedAt": "2026-10-14T10:00:00.000Z"
        }
      ]
    }
  ]
}
```

Possible errors:

- `401`: missing or invalid token.
- `500`: internal server error.

Frontend behavior:

- Treat `200` with an empty `data` array as "no pricing configured yet".
- Validate `vehicleId` on the frontend before calling this endpoint. The backend currently does not explicitly validate this query parameter.

## Recommended Frontend Workflow

### 1. App Boot

1. Read `riderToken` from secure storage.
2. If no token exists, send rider to login/signup.
3. If token exists, attach it to all protected requests:

```ts
headers: {
  Authorization: `Bearer ${riderToken}`,
  "Content-Type": "application/json"
}
```

4. Fetch `/rider/delivery/get-vehicles`.
5. Fetch `/rider/delivery/history?deliveryStatus=Accepted` and `/rider/delivery/history?deliveryStatus=In_transit` to restore active jobs.
6. Optionally fetch `/rider/pricing` to know whether pricing setup is complete.
7. If any protected request returns `401`, clear token and redirect to login.

### 2. Authentication Flow

Signup:

1. Validate the signup form locally with the same rules listed above.
2. Call `POST /auth/rider/signup`.
3. Store `response.data.token`.
4. Store `response.data.data` as the local rider profile snapshot.
5. Navigate to vehicle onboarding.

Login:

1. Call `POST /auth/rider/login`.
2. Store `response.data.token`.
3. Store `response.data.data` as the local rider profile snapshot.
4. Fetch vehicles and active jobs.
5. Route rider based on setup state.

Recommended local normalized auth object:

```ts
const normalized = {
  rider: response.data.data,
  token: response.data.token,
};
```

### 3. Rider Setup Flow

The rider should not be allowed to accept jobs until they have at least one approved vehicle.

Recommended screen order:

1. Account created or logged in.
2. Vehicle registration form.
3. Vehicle list and approval state.
4. Pricing setup for approved vehicles.
5. Delivery marketplace.

Vehicle setup logic:

```ts
const approvedVehicles = vehicles.filter((vehicle) => vehicle.isApproved);

if (vehicles.length === 0) {
  showVehicleRegistration();
} else if (approvedVehicles.length === 0) {
  showPendingApprovalState();
} else {
  showRiderDashboard();
}
```

Current backend auto-approves vehicles, but the UI should still be built for pending and rejected states because the schema already supports `isApproved` and `rejectionReason`.

### 4. Pricing Setup Flow

For every approved vehicle:

1. Fetch existing pricing with `/rider/pricing?vehicleId=<vehicleId>`.
2. Prefill four rows: `0_3KM`, `3_10KM`, `10_25KM`, `25_PLUS_KM`.
3. Let rider edit `baseFee` and `perKmRate`.
4. Submit the array to `POST /rider/pricing`.
5. On success, cache returned pricing entries by `vehicleId`.

Recommended UX rules:

- Show amount inputs as whole currency values unless the backend team decides to use minor units.
- Prevent negative values and decimals.
- Warn if a rider leaves a bracket empty.
- Disable pricing setup for unapproved vehicles.

### 5. Delivery Marketplace Flow

Use `/rider/delivery/pending-deliveries` for the job feed.

Recommended behavior:

1. Default to `orderBy=latest`.
2. Provide sort controls for `latest`, `oldest`, `priceDesc`, and `priceAsc`.
3. Display pickup address, delivery address, package category, estimated/final price, payment type, and distance if the frontend computes it from coordinates.
4. Require the rider to select an approved vehicle before accepting a job.
5. Call `PATCH /rider/delivery/accept-delivery`.
6. On success, navigate to active delivery detail.
7. On `404`, remove the job from the list because it may have already been accepted.

Polling:

- There is no realtime API yet.
- Use manual refresh or light polling while the marketplace screen is visible.
- Avoid aggressive polling to reduce backend load.

### 6. Active Delivery Flow

State machine:

```text
Pending -> Accepted -> In_transit -> Delivered
```

Rider release path:

```text
Accepted -> Pending
In_transit -> Pending
```

Recommended UI by status:

| Status       | Screen State                         | Primary Action      |
| ------------ | ------------------------------------ | ------------------- |
| `Accepted`   | Rider has accepted but not picked up | Confirm pickup      |
| `In_transit` | Rider has picked up item             | Mark delivered      |
| `Delivered`  | Job completed                        | Show in history     |
| `Pending`    | Job is not assigned to this rider    | Show in marketplace |

Action mapping:

```ts
if (delivery.deliveryStatus === "Accepted") {
  showConfirmPickupButton();
}

if (delivery.deliveryStatus === "In_transit") {
  showMarkDeliveredButton();
}

if (["Accepted", "In_transit"].includes(delivery.deliveryStatus)) {
  showReleaseDeliveryButton();
}
```

After every action, replace the local delivery object with the response `data`.

### 7. History Flow

Use `/rider/delivery/history`.

Recommended filters:

- All history: no `deliveryStatus`.
- Active: fetch `Accepted` and `In_transit`.
- Completed: `Delivered`.
- Released jobs will not remain in rider history after release because the backend clears `riderId`.

Empty states:

- `404` with `No delivery assigned yet` should show an empty history screen.

### 8. Error Handling Strategy

Recommended frontend mapping:

| Status | Meaning                            | Frontend Action                                            |
| ------ | ---------------------------------- | ---------------------------------------------------------- |
| `400`  | Validation issue                   | Show field-level error when possible                       |
| `401`  | Missing, expired, or invalid token | Clear session and redirect to login                        |
| `403`  | Forbidden business action          | Show message and refresh relevant data                     |
| `404`  | Missing data or state changed      | Treat list endpoints as empty; for actions, refresh screen |
| `409`  | Duplicate resource                 | Show conflict message, usually email or plate number       |
| `500`  | Server error                       | Show retry state and log details                           |

Client error parser:

```ts
function getApiErrorMessage(errorBody: any) {
  return errorBody?.error || errorBody?.message || "Something went wrong";
}
```

### 9. Suggested Frontend API Client

```ts
const API_BASE_URL = "http://localhost:5000/api/v1";

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string,
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw {
      status: response.status,
      message: body?.error || body?.message || "Request failed",
      body,
    };
  }

  return body;
}
```

Example rider service methods:

```ts
export function loginRider(payload: { email: string; password: string }) {
  return apiRequest<{
    success: true;
    message: string;
    data: RiderAuthResponseData;
  }>("/auth/rider/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getPendingDeliveries(
  token: string,
  orderBy: OrderBy = "latest",
) {
  return apiRequest<{
    success: true;
    message: string;
    data: Delivery[];
  }>(`/rider/delivery/pending-deliveries?orderBy=${orderBy}`, {}, token);
}

export function acceptDelivery(
  token: string,
  payload: { deliveryId: string; vehicleId: string },
) {
  return apiRequest<{
    success: true;
    message: string;
    data: Delivery;
  }>(
    "/rider/delivery/accept-delivery",
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    token,
  );
}
```

### 10. Frontend QA Checklist

- Signup stores token from `response.data.token`.
- Login stores token from `response.data.token`.
- Protected requests include `Authorization: Bearer <token>`.
- Missing token redirects to auth.
- Vehicle registration sends image fields as strings.
- No vehicle state is handled.
- Pending approval state is handled, even though vehicles are currently auto-approved.
- Pending deliveries `404` is treated as an empty list.
- History `404` is treated as an empty list.
- Accept action handles race-condition `404`.
- Confirm pickup button only appears for `Accepted`.
- Mark delivered button only appears for `In_transit`.
- Rider cancel/release returns job to `Pending`, not `Cancelled`.
- Pricing form sends an array, not an object.
- Pricing form limits to maximum four brackets per submission.
- The UI uses the backend spelling `reciever*` when reading delivery data.
