ALTER TABLE "custom_domains" ADD COLUMN "held_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "custom_domains" ADD COLUMN "broken_since" timestamp with time zone;