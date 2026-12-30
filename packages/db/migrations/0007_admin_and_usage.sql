CREATE TABLE "admin_audit" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"via" text NOT NULL,
	"actor" text NOT NULL,
	"action" text NOT NULL,
	"target" text NOT NULL,
	"user_id" text,
	"reason" text,
	"note" text DEFAULT '' NOT NULL,
	"request_id" text
);
--> statement-breakpoint
CREATE TABLE "admin_nonces" (
	"nonce" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_prices" (
	"model" text NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"input_micros" bigint NOT NULL,
	"output_micros" bigint NOT NULL,
	CONSTRAINT "ai_prices_model_valid_from_pk" PRIMARY KEY("model","valid_from"),
	CONSTRAINT "ai_prices_not_negative_check" CHECK ("ai_prices"."input_micros" >= 0 and "ai_prices"."output_micros" >= 0)
);
--> statement-breakpoint
CREATE TABLE "daily_counts" (
	"day" date NOT NULL,
	"name" text NOT NULL,
	"total" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "daily_counts_day_name_pk" PRIMARY KEY("day","name"),
	CONSTRAINT "daily_counts_name_check" CHECK ("daily_counts"."name" in ('accountCreated', 'accountDeleted', 'pageCreated', 'pagePublished', 'pageDeleted'))
);
--> statement-breakpoint
CREATE TABLE "site_visits" (
	"day" date NOT NULL,
	"area" text NOT NULL,
	"source" text NOT NULL,
	"visits" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "site_visits_day_area_source_pk" PRIMARY KEY("day","area","source"),
	CONSTRAINT "site_visits_area_check" CHECK ("site_visits"."area" in ('home', 'tour', 'login', 'app')),
	CONSTRAINT "site_visits_source_check" CHECK ("site_visits"."source" in ('direct', 'search', 'social', 'portfolio', 'other'))
);
--> statement-breakpoint
CREATE TABLE "template_settings" (
	"template_id" text PRIMARY KEY NOT NULL,
	"is_live" boolean NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "template_settings_fallback_check" CHECK ("template_settings"."is_live" or "template_settings"."template_id" <> 'ink')
);
--> statement-breakpoint
CREATE TABLE "user_days" (
	"user_id" text NOT NULL,
	"day" date NOT NULL,
	CONSTRAINT "user_days_user_id_day_pk" PRIMARY KEY("user_id","day")
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "banned_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "ban_reason" text;--> statement-breakpoint
ALTER TABLE "user_days" ADD CONSTRAINT "user_days_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "admin_audit_at_idx" ON "admin_audit" USING btree ("at","id");--> statement-breakpoint
CREATE INDEX "admin_audit_user_id_idx" ON "admin_audit" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "admin_nonces_expires_at_idx" ON "admin_nonces" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "user_days_day_idx" ON "user_days" USING btree ("day");--> statement-breakpoint
CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_ban_reason_check" CHECK ("users"."ban_reason" in ('spam', 'impersonation', 'scam', 'offensive', 'other'));--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_ban_check" CHECK (("users"."banned_at" is null) = ("users"."ban_reason" is null));--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_admin_not_banned_check" CHECK ("users"."role" <> 'admin' or "users"."banned_at" is null);--> statement-breakpoint
-- Written by hand from here on: drizzle-kit does not know triggers.
-- Counts something that happened today (UTC). The name comes from the trigger.
CREATE FUNCTION "count_daily"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	INSERT INTO "daily_counts" ("day", "name", "total")
	VALUES ((now() AT TIME ZONE 'utc')::date, TG_ARGV[0], 1)
	ON CONFLICT ("day", "name") DO UPDATE SET "total" = "daily_counts"."total" + 1;
	RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "users_count_created" AFTER INSERT ON "users" FOR EACH ROW EXECUTE FUNCTION "count_daily"('accountCreated');--> statement-breakpoint
CREATE TRIGGER "users_count_deleted" AFTER DELETE ON "users" FOR EACH ROW EXECUTE FUNCTION "count_daily"('accountDeleted');--> statement-breakpoint
CREATE TRIGGER "portfolios_count_created" AFTER INSERT ON "portfolios" FOR EACH ROW EXECUTE FUNCTION "count_daily"('pageCreated');--> statement-breakpoint
CREATE TRIGGER "portfolios_count_deleted" AFTER DELETE ON "portfolios" FOR EACH ROW EXECUTE FUNCTION "count_daily"('pageDeleted');--> statement-breakpoint
CREATE TRIGGER "portfolios_count_published" AFTER UPDATE ON "portfolios" FOR EACH ROW WHEN (OLD."published_at" IS NULL AND NEW."published_at" IS NOT NULL) EXECUTE FUNCTION "count_daily"('pagePublished');--> statement-breakpoint
-- What happened before there were counts, as far as the rows that are left can tell.
INSERT INTO "daily_counts" ("day", "name", "total")
SELECT ("created_at" AT TIME ZONE 'utc')::date, 'accountCreated', count(*) FROM "users" GROUP BY 1
UNION ALL
SELECT ("created_at" AT TIME ZONE 'utc')::date, 'pageCreated', count(*) FROM "portfolios" GROUP BY 1
UNION ALL
SELECT ("published_at" AT TIME ZONE 'utc')::date, 'pagePublished', count(*) FROM "portfolios" WHERE "published_at" IS NOT NULL GROUP BY 1;--> statement-breakpoint
-- The log of what admins did can only grow.
CREATE FUNCTION "keep_admin_audit"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	RAISE EXCEPTION 'admin_audit can only be added to';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "admin_audit_keep_rows" BEFORE UPDATE OR DELETE ON "admin_audit" FOR EACH ROW EXECUTE FUNCTION "keep_admin_audit"();--> statement-breakpoint
CREATE TRIGGER "admin_audit_keep_table" BEFORE TRUNCATE ON "admin_audit" FOR EACH STATEMENT EXECUTE FUNCTION "keep_admin_audit"();--> statement-breakpoint
-- https://ai.google.dev/gemini-api/docs/pricing, read on 30 Dec 2026. The first price is an introduction.
INSERT INTO "ai_prices" ("model", "valid_from", "input_micros", "output_micros") VALUES
	('gemini-3.8-flash', '2026-01-01T00:00:00Z', 750000, 3750000),
	('gemini-3.8-flash', '2027-01-01T00:00:00Z', 1500000, 7500000);
