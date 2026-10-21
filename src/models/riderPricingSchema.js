import {
  pgTable,
  pgEnum,
  uuid,
  text,
  timestamp,
  integer,
  boolean,
  numeric,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { rider } from "./riderSchema.js";
import { vehicle } from "./vehicleSchema.js";

export const distanceBracket = pgEnum("distanceBracket", [
  "0_3KM",
  "3_10KM",
  "10_25KM",
  "25_PLUS_KM",
]);

export const riderPricing = pgTable("rider_pricing", {
  id: uuid("id").defaultRandom().primaryKey(),
  riderId: uuid("riderId")
    .references(() => rider.id)
    .notNull(),
  vehicleId: uuid("vehicleId")
    .references(() => vehicle.id)
    .notNull(),
  distanceBracket: distanceBracket("distanceBracket").notNull(),

  // Base flat fee for this bracket (in smallest currency unit, e.g. kobo)
  baseFee: integer("baseFee").notNull(),

  // Additional charge per kilometre within the bracket
  perKmRate: integer("perKmRate").notNull(),

  // Rider can deactivate old rate cards without deleting them
  isActive: boolean("isActive").default(true).notNull(),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const riderPricingRelations = relations(riderPricing, ({ one }) => ({
  rider: one(rider, {
    fields: [riderPricing.riderId],
    references: [rider.id],
  }),
  vehicle: one(vehicle, {
    fields: [riderPricing.vehicleId],
    references: [vehicle.id],
  }),
}));
