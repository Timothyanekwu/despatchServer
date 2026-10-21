/**
 * Distance Calculation Service with Resilient Routing
 *
 * Primary: Real road network distance via OSRM (Open Source Routing Machine).
 * Fallback: Great-circle Haversine formula multiplied by a 1.3x urban road factor.
 *
 * If OSRM is slow (>2s), down, or rate-limited, the system falls back seamlessly
 * without crashing or returning an error to the customer.
 */

const toRadians = (deg) => (deg * Math.PI) / 180;
const EARTH_RADIUS_KM = 6371;
const ROAD_FACTOR_MULTIPLIER = 1.3; // +30% to approximate road winding from straight-line
const OSRM_TIMEOUT_MS = 2000; // 2 seconds strict timeout

/**
 * Calculate straight-line distance using the Haversine formula.
 *
 * @param {{ lat: number, lng: number }} from - Pickup coordinates
 * @param {{ lat: number, lng: number }} to   - Delivery coordinates
 * @param {boolean} [applyRoadFactor=true]    - Whether to multiply by 1.3 for estimated road distance
 * @returns {number} Distance in kilometres (rounded to 2 decimal places)
 */
export const calculateHaversineDistance = (from, to, applyRoadFactor = true) => {
  const dLat = toRadians(to.lat - from.lat);
  const dLng = toRadians(to.lng - from.lng);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(from.lat)) *
      Math.cos(toRadians(to.lat)) *
      Math.sin(dLng / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const straightKm = EARTH_RADIUS_KM * c;
  const finalKm = applyRoadFactor ? straightKm * ROAD_FACTOR_MULTIPLIER : straightKm;

  return Math.round(finalKm * 100) / 100;
};

/**
 * Fetch driving distance from OSRM with strict timeout.
 *
 * @param {{ lat: number, lng: number }} from
 * @param {{ lat: number, lng: number }} to
 * @returns {Promise<number>} Distance in kilometres
 */
const fetchRoadDistanceOSRM = async (from, to) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), OSRM_TIMEOUT_MS);

  try {
    // Note: OSRM uses {longitude},{latitude}
    const url = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=false`;

    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`OSRM HTTP status ${response.status}`);
    }

    const data = await response.json();
    if (data.code !== "Ok" || !data.routes || data.routes.length === 0) {
      throw new Error("No route found from OSRM");
    }

    const distanceInMeters = data.routes[0].distance;
    const distanceKm = Math.round((distanceInMeters / 1000) * 100) / 100;

    // If points are distinct but OSRM returned 0 (e.g., snapped to same offshore point), fallback to Haversine
    if (distanceKm === 0 && (from.lat !== to.lat || from.lng !== to.lng)) {
      throw new Error("OSRM returned 0 distance for distinct coordinates");
    }

    return distanceKm;
  } finally {
    clearTimeout(timeoutId);
  }
};

/**
 * Resilient Distance Calculator.
 *
 * Attempts to get exact road driving distance from OSRM. If OSRM fails or
 * exceeds 2 seconds, silently falls back to Haversine with a 1.3x road factor.
 *
 * @param {{ lat: number, lng: number }} from - Pickup coordinates
 * @param {{ lat: number, lng: number }} to   - Delivery coordinates
 * @returns {Promise<number>} Distance in kilometres
 */
export const calculateDistance = async (from, to) => {
  try {
    return await fetchRoadDistanceOSRM(from, to);
  } catch (error) {
    console.warn(
      `[Distance Service] OSRM unavailable (${error.message}). Falling back to Haversine + ${ROAD_FACTOR_MULTIPLIER}x road factor.`,
    );
    return calculateHaversineDistance(from, to, true);
  }
};

/**
 * Determine the distance bracket for a given distance.
 *
 * @param {number} distanceKm - Distance in kilometres
 * @returns {"0_3KM" | "3_10KM" | "10_25KM" | "25_PLUS_KM"} bracket enum value
 */
export const getDistanceBracket = (distanceKm) => {
  if (distanceKm <= 3) return "0_3KM";
  if (distanceKm <= 10) return "3_10KM";
  if (distanceKm <= 25) return "10_25KM";
  return "25_PLUS_KM";
};

