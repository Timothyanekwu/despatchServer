import { z } from "zod";

export const deliveryStatuses = [
  "Pending",
  "Accepted",
  "In_transit",
  "Delivered",
  "Cancelled",
];

export const productCategories = [
  "GROCERIES",
  "FOOD",
  "BEVERAGES",
  "ELECTRONICS",
  "CLOTHING",
  "PHARMACEUTICALS",
  "DOCUMENT",
  "OTHER",
];

export const paymentTypes = ["ONLINE", "COD"];

const nonEmptyString = (message) => z.string().trim().min(1, { message });

export const deliveryValidator = z.object({
  productName: nonEmptyString("Product name is required"),
  productDescription: z.string().optional(),
  productImage: nonEmptyString("Product image is required"),
  productCategory: z.enum(productCategories),

  senderPhone: nonEmptyString("Sender phone is required"),
  pickupAddress: nonEmptyString("Pickup address is required"),
  pickupNote: z.string().optional(),
  pickupLatitude: z.number({ required_error: "Pickup latitude is required" }),
  pickupLongitude: z.number({ required_error: "Pickup longitude is required" }),

  recieverName: nonEmptyString("Receiver name is required"),
  recieverEmail: z.string().email("Invalid receiver email"),
  recieverContact: nonEmptyString("Receiver contact is required"),
  deliveryAddress: nonEmptyString("Delivery address is required"),
  deliveryNote: z.string().optional(),
  deliveryLatitude: z.number({
    required_error: "Delivery latitude is required",
  }),
  deliveryLongitude: z.number({
    required_error: "Delivery longitude is required",
  }),

  paymentType: z.enum(paymentTypes),
  estimatedPrice: z.number().int().positive().optional(),
  price: z.number().int().positive().optional(), // backwards compatibility
  quantity: z.number().int().positive().default(1),
});

export const deliveryIdValidator = z.object({
  deliveryId: z.uuid(),
});

export const acceptDeliveryValidator = deliveryIdValidator.extend({
  vehicleId: z.uuid(),
});

export const deliveryStatusValidator = z
  .enum(deliveryStatuses)
  .default("Pending");

export const orderByValidator = z.enum(
  ["priceAsc", "priceDesc", "latest", "oldest"],
  "Invalid order by option",
);
