CREATE TYPE "public"."pricingMethod" AS ENUM('ALGORITHM', 'NEGOTIATED', 'MANUAL');--> statement-breakpoint
CREATE TYPE "public"."distanceBracket" AS ENUM('0_3KM', '3_10KM', '10_25KM', '25_PLUS_KM');--> statement-breakpoint
CREATE TABLE "rider_pricing" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"riderId" uuid NOT NULL,
	"vehicleId" uuid NOT NULL,
	"distanceBracket" "distanceBracket" NOT NULL,
	"baseFee" integer NOT NULL,
	"perKmRate" integer NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "delivery" ALTER COLUMN "deliveryStatus" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "delivery" ALTER COLUMN "deliveryStatus" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "delivery" ALTER COLUMN "price" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "delivery" ADD COLUMN "senderPhone" varchar(15) NOT NULL;--> statement-breakpoint
ALTER TABLE "delivery" ADD COLUMN "pickupNote" text;--> statement-breakpoint
ALTER TABLE "delivery" ADD COLUMN "estimatedPrice" integer;--> statement-breakpoint
ALTER TABLE "delivery" ADD COLUMN "finalPrice" integer;--> statement-breakpoint
ALTER TABLE "delivery" ADD COLUMN "pricingMethod" "pricingMethod" DEFAULT 'ALGORITHM';--> statement-breakpoint
ALTER TABLE "delivery" ADD COLUMN "recieverName" varchar(255) NOT NULL;--> statement-breakpoint
ALTER TABLE "delivery" ADD COLUMN "recieverEmail" text NOT NULL;--> statement-breakpoint
ALTER TABLE "delivery" ADD COLUMN "recieverContact" varchar(15) NOT NULL;--> statement-breakpoint
ALTER TABLE "delivery" ADD COLUMN "pickupLatitude" numeric(10, 8) NOT NULL;--> statement-breakpoint
ALTER TABLE "delivery" ADD COLUMN "pickupLongitude" numeric(11, 8) NOT NULL;--> statement-breakpoint
ALTER TABLE "delivery" ADD COLUMN "deliveryLatitude" numeric(10, 8) NOT NULL;--> statement-breakpoint
ALTER TABLE "delivery" ADD COLUMN "deliveryLongitude" numeric(11, 8) NOT NULL;--> statement-breakpoint
ALTER TABLE "delivery" ADD COLUMN "deliveryNote" text;--> statement-breakpoint
ALTER TABLE "delivery" ADD COLUMN "updated_at" timestamp DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "rider_pricing" ADD CONSTRAINT "rider_pricing_riderId_rider_id_fk" FOREIGN KEY ("riderId") REFERENCES "public"."rider"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rider_pricing" ADD CONSTRAINT "rider_pricing_vehicleId_vehicle_id_fk" FOREIGN KEY ("vehicleId") REFERENCES "public"."vehicle"("id") ON DELETE no action ON UPDATE no action;