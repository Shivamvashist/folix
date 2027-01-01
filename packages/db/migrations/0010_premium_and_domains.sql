-- Made once as 0008 and 0009, before the waitlist went out first. A database that has those already, such
-- as a developer's own, passes through this unchanged.
CREATE TABLE IF NOT EXISTS "custom_domains" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"portfolio_id" uuid NOT NULL,
	"hostname" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"live_at" timestamp with time zone,
	"checked_at" timestamp with time zone,
	"held_at" timestamp with time zone,
	"broken_since" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "custom_domains_portfolioId_unique" UNIQUE("portfolio_id"),
	CONSTRAINT "custom_domains_status_check" CHECK ("custom_domains"."status" in ('pending', 'live'))
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "premium_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"feature" text,
	"place" text NOT NULL,
	"step" text NOT NULL,
	"detail" text,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "premium_events_feature_check" CHECK ("premium_events"."feature" in ('templates', 'address', 'badge', 'portfolios', 'stats')),
	CONSTRAINT "premium_events_place_check" CHECK ("premium_events"."place" in ('sidebar', 'menu', 'home', 'new', 'gallery', 'template', 'editor', 'publish', 'launch', 'dashboard', 'settings', 'premium')),
	CONSTRAINT "premium_events_step_check" CHECK ("premium_events"."step" in ('seen', 'opened', 'wanted'))
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "premium_passes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"pass" text NOT NULL,
	"source" text NOT NULL,
	"reference" text,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"ended_early_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "premium_passes_reference_unique" UNIQUE("reference"),
	CONSTRAINT "premium_passes_pass_check" CHECK ("premium_passes"."pass" in ('month', 'quarter')),
	CONSTRAINT "premium_passes_source_check" CHECK ("premium_passes"."source" in ('gift', 'payment')),
	CONSTRAINT "premium_passes_order_check" CHECK ("premium_passes"."ends_at" > "premium_passes"."starts_at")
);
--> statement-breakpoint
ALTER TABLE "portfolios" ADD COLUMN IF NOT EXISTS "hides_badge" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE "portfolios" ADD COLUMN IF NOT EXISTS "uses_subdomain" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE "custom_domains" ADD COLUMN IF NOT EXISTS "held_at" timestamp with time zone;
--> statement-breakpoint
ALTER TABLE "custom_domains" ADD COLUMN IF NOT EXISTS "broken_since" timestamp with time zone;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "custom_domains" ADD CONSTRAINT "custom_domains_portfolio_id_portfolios_id_fk" FOREIGN KEY ("portfolio_id") REFERENCES "public"."portfolios"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "premium_events" ADD CONSTRAINT "premium_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "premium_passes" ADD CONSTRAINT "premium_passes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "custom_domains_live_hostname_idx" ON "custom_domains" USING btree ("hostname") WHERE "custom_domains"."status" = 'live';
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "custom_domains_hostname_idx" ON "custom_domains" USING btree ("hostname");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "premium_events_at_idx" ON "premium_events" USING btree ("at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "premium_events_user_id_idx" ON "premium_events" USING btree ("user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "premium_passes_user_id_idx" ON "premium_passes" USING btree ("user_id");
