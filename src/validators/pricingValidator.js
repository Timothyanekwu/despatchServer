import { z } from "zod";

const distanceBrackets = ["0_3KM", "3_10KM", "10_25KM", "25_PLUS_KM"];

/**
 * Validate a single pricing bracket entry.
 * baseFee and perKmRate are in the smallest currency unit (e.g. kobo).
 */
const pricingBracketValidator = z.object({
  vehicleId: z.string().uuid("Invalid vehicle ID"),
  distanceBracket: z.enum(distanceBrackets, {
    errorMap: () => ({
      message: `Distance bracket must be one of: ${distanceBrackets.join(", ")}`,
    }),
  }),
  baseFee: z
    .number()
    .int("Base fee must be a whole number")
    .min(0, "Base fee cannot be negative"),
  perKmRate: z
    .number()
    .int("Per-km rate must be a whole number")
    .min(0, "Per-km rate cannot be negative"),
});

/**
 * Validate a batch submission — rider submits all brackets for a vehicle at once.
 * The array must have between 1 and 4 entries (one per bracket).
 */
export const riderPricingValidator = z
  .array(pricingBracketValidator)
  .min(1, "At least one pricing bracket is required")
  .max(4, "Maximum of 4 pricing brackets allowed");

/**
 * Validate a price estimate request from a customer.
 * Coordinates are provided directly by the frontend (via device GPS & Google Autocomplete).
 */
export const priceEstimateValidator = z.object({
  pickupLatitude: z.number({ required_error: "Pickup latitude is required" }),
  pickupLongitude: z.number({ required_error: "Pickup longitude is required" }),
  deliveryLatitude: z.number({
    required_error: "Delivery latitude is required",
  }),
  deliveryLongitude: z.number({
    required_error: "Delivery longitude is required",
  }),
  pickupAddress: z.string().optional(),
  deliveryAddress: z.string().optional(),
  riderId: z.string().uuid("Invalid rider ID").optional(),
  vehicleId: z.string().uuid("Invalid vehicle ID").optional(),
});


