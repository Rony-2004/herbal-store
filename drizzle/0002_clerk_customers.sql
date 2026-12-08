ALTER TABLE "users" DROP CONSTRAINT "users_login_details";--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "clerk_id" text;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_clerk_id_unique" UNIQUE("clerk_id");--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_login_details" CHECK (("users"."role" = 'customer' AND "users"."clerk_id" IS NOT NULL AND "users"."email" IS NULL AND "users"."password_hash" IS NULL)
        OR ("users"."role" = 'admin' AND "users"."clerk_id" IS NULL AND "users"."email" IS NOT NULL AND "users"."password_hash" IS NOT NULL));