ALTER TABLE "waitlist" DROP CONSTRAINT "waitlist_price_check";--> statement-breakpoint
ALTER TABLE "waitlist" DROP COLUMN "price_usd";--> statement-breakpoint
ALTER TABLE "waitlist" ADD COLUMN "monthly_price_inr" integer;--> statement-breakpoint
ALTER TABLE "waitlist" ADD CONSTRAINT "waitlist_price_check" CHECK ("waitlist"."monthly_price_inr" between 0 and 1000);