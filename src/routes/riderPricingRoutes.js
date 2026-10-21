import express from "express";
import verifyRiderToken from "../middlewares/verifyRiderToken.js";
import {
  submitPricing,
  getMyPricing,
} from "../controllers/pricingController.js";

const riderPricingRoutes = express.Router();

// AUTHENTICATED ROUTES
riderPricingRoutes.use(verifyRiderToken);

// RIDER'S PRICING ROUTES
riderPricingRoutes.post("/", submitPricing);
riderPricingRoutes.get("/", getMyPricing);

export default riderPricingRoutes;
