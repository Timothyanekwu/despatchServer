# Glossary

- **Despatch:** The delivery logistics backend connecting customers with independent dispatch riders.
- **Customer:** A user who requests price estimates, creates deliveries, and tracks/cancels orders.
- **Rider (Despatch Rider):** An independent courier who registers vehicles, sets pricing rate cards, and fulfills deliveries.
- **Vehicle:** A rider's registered transport (`BICYCLE`, `BIKE`, `CAR`, `VAN`, `TRUCK`, `TRAILER`, `BUS`) approved for a specific `goodsType`.
- **Delivery:** A pickup-and-dropoff order progressing through `Pending` → `Accepted` → `In_transit` → `Delivered` (or `Cancelled`).
- **Distance Bracket:** Standardized trip distance tier (`0_3KM`, `3_10KM`, `10_25KM`, `25_PLUS_KM`) used to look up rider pricing.
- **Rate Card (`rider_pricing`):** A rider's per-vehicle, per-bracket `baseFee` and `perKmRate` configuration.
- **OSRM:** Open Source Routing Machine (`router.project-osrm.org`), used as the primary real road driving distance provider (2s timeout).
- **Haversine Fallback:** Great-circle distance multiplied by a `1.3x` urban road winding factor when OSRM is unavailable.
- **Nominatim:** OpenStreetMap geocoding API wrapped by `src/utils/geocode.js` (rate-limited to ~1 req/s, cached in memory, biased toward Nigeria `countrycodes=ng`).
- **COD / ONLINE:** Supported `paymentType` enum values (`Cash on Delivery` vs `Online`).
- **Drizzle ORM / Drizzle Kit:** Type-safe PostgreSQL query builder and SQL migration generator.
