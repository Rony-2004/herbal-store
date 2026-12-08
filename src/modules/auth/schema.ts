import { sql } from "drizzle-orm";
import { check, index, integer, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

export const userRole = pgEnum("user_role", ["customer", "admin"]);

export const users = pgTable(
  "users",
  {
    id: uuid().primaryKey().defaultRandom(),
    // Customers log in with Clerk (Google or an email code). This links their
    // Clerk account to their orders here. The admin has none.
    clerkId: text("clerk_id").unique(),
    // Only the admin has an email and password here. Customers never do.
    email: text().unique(),
    passwordHash: text("password_hash"),
    name: text().notNull().default(""),
    role: userRole().notNull().default("customer"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // The shop has exactly one admin. The database enforces it, not just the script.
    uniqueIndex("users_single_admin").on(t.role).where(sql`${t.role} = 'admin'`),
    // Each role has exactly the login details it uses, so one can never log in the other way.
    check(
      "users_login_details",
      sql`(${t.role} = 'customer' AND ${t.clerkId} IS NOT NULL AND ${t.email} IS NULL AND ${t.passwordHash} IS NULL)
        OR (${t.role} = 'admin' AND ${t.clerkId} IS NULL AND ${t.email} IS NOT NULL AND ${t.passwordHash} IS NOT NULL)`,
    ),
  ],
);

export const sessions = pgTable(
  "sessions",
  {
    // Only a hash is stored, so a database leak does not expose usable sessions.
    tokenHash: text("token_hash").primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("sessions_user").on(t.userId)],
);

/**
 * One-time links that let the admin choose a password in the browser. Only a
 * hash is stored, and a link stops working once used or after 30 minutes.
 */
export const adminSetupTokens = pgTable("admin_setup_tokens", {
  tokenHash: text("token_hash").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

/** Counters for admin login limits, one row per limit. */
export const rateLimits = pgTable("rate_limits", {
  key: text().primaryKey(),
  count: integer().notNull(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
});
