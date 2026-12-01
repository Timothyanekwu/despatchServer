import { db } from "../db.js";
import { riderPricing } from "../models/riderPricingSchema.js";
import { vehicle } from "../models/vehicleSchema.js";
import { and, eq } from "drizzle-orm";
import { AppError } from "../utils/customError.js";
import { calculateDistance, getDistanceBracket } from "../utils/distance.js";

// ──────────────────────────────────────────
// System-wide default rates (in direct whole Naira ₦)
// ──────────────────────────────────────────
const SYSTEM_DEFAULTS = {
  "0_3KM": { baseFee: 1000, perKmRate: 150 }, // ~₦1,200 - ₦1,450 for short trips
  "3_10KM": { baseFee: 1200, perKmRate: 250 }, // ~₦1,950 - ₦3,700 (e.g. 3.7km = ₦2,125)
  "10_25KM": { baseFee: 2500, perKmRate: 300 }, // ~₦5,500 - ₦10,000 (e.g. 20km = ₦8,500)
  "25_PLUS_KM": { baseFee: 3500, perKmRate: 250 }, // ₦9,750+ (e.g. 30km = ₦11,000)
};

// Price guardrails (in whole Naira ₦)
const MIN_PRICE = 1000; // ₦1,000 minimum charge
const MAX_PRICE = 50000; // ₦50,000 maximum charge

/**
 * Clamp a value between a minimum and maximum.
 */
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

// ──────────────────────────────────────────
// RIDER'S OPERATION: Submit or update pricing rate card
// ──────────────────────────────────────────
export const upsertRiderPricing = async ({ riderId, pricingEntries }) => {
  // Validate that all vehicles belong to this rider
  const vehicleIds = [...new Set(pricingEntries.map((e) => e.vehicleId))];

  for (const vehicleId of vehicleIds) {
    const validVehicle = await db.query.vehicle.findFirst({
      where: (v, { eq, and }) =>
        and(
          eq(v.id, vehicleId),
          eq(v.riderId, riderId),
          eq(v.isApproved, true),
        ),
    });

    if (!validVehicle) {
      throw new AppError(
        `Vehicle ${vehicleId} is not valid or not approved`,
        403,
      );
    }
  }

  const results = [];

  for (const entry of pricingEntries) {
    // Check if a rate card already exists for this rider + vehicle + bracket
    const existing = await db.query.riderPricing.findFirst({
      where: (rp, { eq, and }) =>
        and(
          eq(rp.riderId, riderId),
          eq(rp.vehicleId, entry.vehicleId),
          eq(rp.distanceBracket, entry.distanceBracket),
        ),
    });

    if (existing) {
      // Update existing rate card
      const [updated] = await db
        .update(riderPricing)
        .set({
          baseFee: entry.baseFee,
          perKmRate: entry.perKmRate,
          isActive: true,
          updatedAt: new Date(),
        })
        .where(eq(riderPricing.id, existing.id))
        .returning();

      results.push(updated);
    } else {
      // Create new rate card
      const [created] = await db
        .insert(riderPricing)
        .values({
          riderId,
          vehicleId: entry.vehicleId,
          distanceBracket: entry.distanceBracket,
          baseFee: entry.baseFee,
          perKmRate: entry.perKmRate,
        })
        .returning();

      results.push(created);
    }
  }

  return {
    data: results,
  };
};

// Canonical bracket display order
const BRACKET_ORDER = {
  "0_3KM": 0,
  "3_10KM": 1,
  "10_25KM": 2,
  "25_PLUS_KM": 3,
};

// ──────────────────────────────────────────
// RIDER'S OPERATION: Get my pricing rate card (grouped by vehicleId)
// ──────────────────────────────────────────
export const getRiderPricing = async ({ riderId, vehicleId }) => {
  const conditions = [
    eq(riderPricing.riderId, riderId),
    eq(riderPricing.isActive, true),
  ];

  if (vehicleId) {
    conditions.push(eq(riderPricing.vehicleId, vehicleId));
  }

  const pricingData = await db
    .select()
    .from(riderPricing)
    .where(and(...conditions));

  const groupedByVehicle = new Map();

  for (const row of pricingData) {
    if (!groupedByVehicle.has(row.vehicleId)) {
      groupedByVehicle.set(row.vehicleId, []);
    }
    groupedByVehicle.get(row.vehicleId).push(row);
  }

  const groupedData = Array.from(groupedByVehicle, ([vId, brackets]) => ({
    vehicleId: vId,
    brackets: brackets.sort(
      (a, b) =>
        (BRACKET_ORDER[a.distanceBracket] ?? 99) -
        (BRACKET_ORDER[b.distanceBracket] ?? 99),
    ),
  }));

  return {
    data: groupedData,
  };
};

// ──────────────────────────────────────────
// PRICING ENGINE: Calculate estimated price
// ──────────────────────────────────────────
export const calculateEstimatedPrice = async ({
  pickupLatitude,
  pickupLongitude,
  deliveryLatitude,
  deliveryLongitude,
  riderId,
  vehicleId,
}) => {
  // 1. Calculate driving distance
  const distance = await calculateDistance(
    { lat: Number(pickupLatitude), lng: Number(pickupLongitude) },
    { lat: Number(deliveryLatitude), lng: Number(deliveryLongitude) },
  );

  // 2. Determine bracket
  const bracket = getDistanceBracket(distance);

  // 3. Try to find rider's rate card for this bracket
  let rateCard = null;

  if (riderId && vehicleId) {
    rateCard = await db.query.riderPricing.findFirst({
      where: (rp, { eq, and }) =>
        and(
          eq(rp.riderId, riderId),
          eq(rp.vehicleId, vehicleId),
          eq(rp.distanceBracket, bracket),
          eq(rp.isActive, true),
        ),
    });
  }

  // 4. Fall back to system defaults if no rate card exists
  const rates = rateCard
    ? { baseFee: rateCard.baseFee, perKmRate: rateCard.perKmRate }
    : SYSTEM_DEFAULTS[bracket];

  // 5. Calculate price
  const rawPrice = rates.baseFee + Math.round(distance * rates.perKmRate);

  // 6. Apply guardrails
  const estimatedPrice = clamp(rawPrice, MIN_PRICE, MAX_PRICE);

  return {
    data: {
      distance,
      bracket,
      estimatedPrice,
      baseFee: rates.baseFee,
      perKmRate: rates.perKmRate,
      usedDefault: !rateCard,
      pickupLatitude: Number(pickupLatitude),
      pickupLongitude: Number(pickupLongitude),
      deliveryLatitude: Number(deliveryLatitude),
      deliveryLongitude: Number(deliveryLongitude),
    },
  };
};
