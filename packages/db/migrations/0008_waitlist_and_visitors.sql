CREATE TABLE "waitlist" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"price_usd" integer,
	"feedback" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "waitlist_email_unique" UNIQUE("email"),
	CONSTRAINT "waitlist_price_check" CHECK ("waitlist"."price_usd" between 0 and 1000)
);
--> statement-breakpoint
ALTER TABLE "site_visits" DROP CONSTRAINT "site_visits_area_check";--> statement-breakpoint
ALTER TABLE "site_visits" ADD COLUMN "day_visitors" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "site_visits" ADD COLUMN "month_visitors" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "site_visits" ADD COLUMN "first_visitors" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE INDEX "waitlist_created_idx" ON "waitlist" USING btree ("created_at");--> statement-breakpoint
ALTER TABLE "site_visits" ADD CONSTRAINT "site_visits_area_check" CHECK ("site_visits"."area" in ('home', 'tour', 'waitlist', 'login', 'app'));