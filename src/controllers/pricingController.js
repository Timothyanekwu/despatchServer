import {
  riderPricingValidator,
  priceEstimateValidator,
} from "../validators/pricingValidator.js";
import {
  upsertRiderPricing,
  getRiderPricing,
  calculateEstimatedPrice,
} from "../services/pricingService.js";

// ──────────────────────────────────────────
// RIDER: Submit / update pricing rate card
// POST /api/v1/rider/pricing
// ──────────────────────────────────────────
export const submitPricing = async (req, res) => {
  try {
    const riderId = req.rider?.id;
    if (!riderId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized access",
      });
    }

    const validateBody = riderPricingValidator.safeParse(req.body);

    if (!validateBody.success) {
      return res.status(400).json({
        success: false,
        message: "Validation Failed",
        error: validateBody.error.issues[0].message,
      });
    }

    const { data } = await upsertRiderPricing({
      riderId,
      pricingEntries: validateBody.data,
    });

    return res.status(200).json({
      success: true,
      message: "Pricing updated successfully",
      data,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : "Internal Server Error",
      error: error.message,
    });
  }
};

// ──────────────────────────────────────────
// RIDER: Get my pricing rate card
// GET /api/v1/rider/pricing?vehicleId=xxx
// ──────────────────────────────────────────
export const getMyPricing = async (req, res) => {
  try {
    const riderId = req.rider?.id;
    if (!riderId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized access",
      });
    }

    const { vehicleId } = req.query;

    const { data } = await getRiderPricing({ riderId, vehicleId });

    return res.status(200).json({
      success: true,
      message: "Pricing retrieved successfully",
      data,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : "Internal Server Error",
      error: error.message,
    });
  }
};

// ──────────────────────────────────────────
// CUSTOMER: Get delivery price estimate
// POST /api/v1/customer/delivery/estimate
// ──────────────────────────────────────────
export const getEstimate = async (req, res) => {
  try {
    const validateBody = priceEstimateValidator.safeParse(req.body);

    if (!validateBody.success) {
      return res.status(400).json({
        success: false,
        message: "Validation Failed",
        error: validateBody.error.issues[0].message,
      });
    }

    const { data } = await calculateEstimatedPrice(validateBody.data);

    return res.status(200).json({
      success: true,
      message: "Price estimate calculated successfully",
      data,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : "Internal Server Error",
      error: error.message,
    });
  }
};
