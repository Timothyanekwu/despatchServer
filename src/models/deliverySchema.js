import {
  pgTable,
  uuid,
  serial,
  text,
  timestamp,
  integer,
  boolean,
  varchar,
  pgEnum,
  numeric,
} from "drizzle-orm/pg-core";
import { customer } from "./customerSchema.js";
import { vehicle } from "./vehicleSchema.js";
import { rider } from "./riderSchema.js";

export const deliveryStatus = pgEnum("deliveryStatus", [
  "Pending",
  "Accepted",
  "In_transit",
  "Delivered",
  "Cancelled",
]);
export const productCategory = pgEnum("productCategory", [
  "GROCERIES",
  "FOOD",
  "BEVERAGES",
  "ELECTRONICS",
  "CLOTHING",
  "PHARMACEUTICALS",
  "DOCUMENT",
  "OTHER",
]);
export const paymentType = pgEnum("paymentType", ["ONLINE", "COD"]);
export const pricingMethod = pgEnum("pricingMethod", [
  "ALGORITHM",
  "NEGOTIATED",
  "MANUAL",
]);

export const delivery = pgTable("delivery", {
  id: uuid("id").defaultRandom().primaryKey(),
  customerId: uuid("customerId").references(() => customer.id),
  riderId: uuid("riderId").references(() => rider.id),
  vehicleId: uuid("vehicleId").references(() => vehicle.id),

  productName: varchar("productName", { length: 255 }).notNull(),
  productDescription: text("productDescription"),
  productImage: text("productImage").notNull(),
  productCategory: productCategory("productCategory").notNull(),

  // Sender / Pickup
  senderPhone: varchar("senderPhone", { length: 15 }).notNull(),
  pickupAddress: text("pickupAddress").notNull(),
  pickupNote: text("pickupNote"),

  deliveryStatus: deliveryStatus("deliveryStatus").notNull(),

  // Pricing (Phase 1 — hybrid pricing support)
  price: integer("price"), // Kept for backwards compatibility
  estimatedPrice: integer("estimatedPrice"),
  finalPrice: integer("finalPrice"),
  pricingMethod: pricingMethod("pricingMethod").default("ALGORITHM"),

  paymentType: paymentType("paymentType").notNull(),
  quantity: integer("quantity").default(1),

  recieverName: varchar("recieverName", { length: 255 }).notNull(),
  recieverEmail: text("recieverEmail").notNull(),
  recieverContact: varchar("recieverContact", { length: 15 }).notNull(),
  deliveryAddress: text("deliveryAddress").notNull(),

  // Coordinates
  pickupLatitude: numeric("pickupLatitude", {
    precision: 10,
    scale: 8,
  }).notNull(),
  pickupLongitude: numeric("pickupLongitude", {
    precision: 11,
    scale: 8,
  }).notNull(),
  deliveryLatitude: numeric("deliveryLatitude", {
    precision: 10,
    scale: 8,
  }).notNull(),
  deliveryLongitude: numeric("deliveryLongitude", {
    precision: 11,
    scale: 8,
  }).notNull(),

  deliveryNote: text("deliveryNote"),

  // Timestamps
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
