/**
 * Geocoding Service — OpenStreetMap Nominatim
 *
 * Converts human-readable addresses into { latitude, longitude } coordinates.
 *
 * - Free, no API key required.
 * - Biased toward Nigeria (countrycodes=ng) but will still return results
 *   from other countries if the query doesn't match anything in Nigeria.
 * - Includes a simple in-memory cache to avoid repeated lookups for the
 *   same address within a single server lifetime.
 * - Honours the Nominatim usage policy: max 1 req/s, custom User-Agent.
 *
 * @see https://nominatim.org/release-docs/develop/api/Search/
 */

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const NOMINATIM_TIMEOUT_MS = 5000; // 5 seconds
const USER_AGENT = "DespatchApp/1.0 (delivery logistics)";

// Simple in-memory cache: address → { latitude, longitude }
const geocodeCache = new Map();

/**
 * Rate-limiter: Nominatim's usage policy requires ≤1 request/second.
 * We track the last request timestamp and delay if necessary.
 */
let lastRequestTime = 0;
const MIN_REQUEST_GAP_MS = 1100; // slightly over 1s to be safe

const waitForRateLimit = async () => {
  const now = Date.now();
  const elapsed = now - lastRequestTime;
  if (elapsed < MIN_REQUEST_GAP_MS) {
    await new Promise((resolve) =>
      setTimeout(resolve, MIN_REQUEST_GAP_MS - elapsed),
    );
  }
  lastRequestTime = Date.now();
};

/**
 * Geocode a single address string into coordinates.
 *
 * @param {string} address - The human-readable address to geocode
 * @returns {Promise<{ latitude: number, longitude: number }>}
 * @throws {Error} if the address cannot be geocoded
 */
export const geocodeAddress = async (address) => {
  if (!address || typeof address !== "string" || address.trim().length === 0) {
    throw new Error("Address is required for geocoding");
  }

  const normalised = address.trim().toLowerCase();

  // Check cache first
  if (geocodeCache.has(normalised)) {
    return geocodeCache.get(normalised);
  }

  // Build the Nominatim search URL
  const params = new URLSearchParams({
    q: address.trim(),
    format: "json",
    limit: "1",
    countrycodes: "ng", // bias toward Nigeria
  });

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), NOMINATIM_TIMEOUT_MS);

  try {
    await waitForRateLimit();

    const response = await fetch(`${NOMINATIM_URL}?${params.toString()}`, {
      signal: controller.signal,
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Nominatim returned HTTP ${response.status}`);
    }

    const results = await response.json();

    if (!results || results.length === 0) {
      throw new Error(
        `Could not find coordinates for address: "${address}". Please provide a more specific address.`,
      );
    }

    const { lat, lon } = results[0];
    const coords = {
      latitude: parseFloat(lat),
      longitude: parseFloat(lon),
    };

    // Validate that Nominatim returned sensible numbers
    if (isNaN(coords.latitude) || isNaN(coords.longitude)) {
      throw new Error(
        `Geocoding returned invalid coordinates for address: "${address}"`,
      );
    }

    // Cache the result
    geocodeCache.set(normalised, coords);

    return coords;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error(
        `Geocoding timed out for address: "${address}". Please try again.`,
      );
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
};

/**
 * Geocode both pickup and delivery addresses in sequence (respecting rate limits).
 *
 * @param {string} pickupAddress  - The sender's / pickup address
 * @param {string} deliveryAddress - The receiver's / delivery address
 * @returns {Promise<{
 *   pickupLatitude: number,
 *   pickupLongitude: number,
 *   deliveryLatitude: number,
 *   deliveryLongitude: number
 * }>}
 */
export const geocodeBothAddresses = async (pickupAddress, deliveryAddress) => {
  const pickup = await geocodeAddress(pickupAddress);
  const delivery = await geocodeAddress(deliveryAddress);

  return {
    pickupLatitude: pickup.latitude,
    pickupLongitude: pickup.longitude,
    deliveryLatitude: delivery.latitude,
    deliveryLongitude: delivery.longitude,
  };
};
