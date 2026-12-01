
import { db } from "../db.js";
import { rider } from "../models/riderSchema.js";
import { vehicle } from "../models/vehicleSchema.js";
import { count, eq } from "drizzle-orm";
import { AppError } from "../utils/customError.js";

const MAX_VEHICLES_PER_RIDER = 4;

export const vehicleRegistrationService = async ({
  vehicleType,
  goodsType,
  selfie,
  vehicleImage,
  licenseImage,
  plateNumber,
  vehicleModel,
  riderId,
}) => {
  const createdVehicle = await db.transaction(async (tx) => {
    // Lock the rider row to serialize concurrent registrations for the same rider
    const [existingRider] = await tx
      .select({ id: rider.id })
      .from(rider)
      .where(eq(rider.id, riderId))
      .for("update");

    if (!existingRider) {
      throw new AppError("Rider not found", 404);
    }

    const [{ value: vehicleCount }] = await tx
      .select({ value: count() })
      .from(vehicle)
      .where(eq(vehicle.riderId, riderId));

    if (vehicleCount >= MAX_VEHICLES_PER_RIDER) {
      throw new AppError(
        `Maximum of ${MAX_VEHICLES_PER_RIDER} vehicles allowed per rider`,
        400,
      );
    }

    const existingVehicle = await tx
      .select()
      .from(vehicle)
      .where(eq(vehicle.plateNumber, plateNumber));

    if (existingVehicle.length > 0) {
      throw new AppError("This vehicle already exists", 409);
    }

    const [insertedVehicle] = await tx
      .insert(vehicle)
      .values({
        vehicleType,
        goodsType,
        selfie,
        vehicleImage,
        licenseImage,
        plateNumber,
        vehicleModel,
        isApproved: true,
        riderId,
      })
      .returning();

    return insertedVehicle;
  });

  return {
    data: {
      vehicleType: createdVehicle.vehicleType,
      goodsType: createdVehicle.goodsType,
      selfie: createdVehicle.selfie,
      vehicleImage: createdVehicle.vehicleImage,
      licenseImage: createdVehicle.licenseImage,
      plateNumber: createdVehicle.plateNumber,
      vehicleModel: createdVehicle.vehicleModel,
      isApproved: createdVehicle.isApproved,
    },
  };
};