import { createHash, randomBytes } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb, type Executor } from "@/shared/db";
import { AppError, isUniqueViolation } from "@/shared/errors";
import { adminSetupTokens, rateLimits, sessions, users } from "./schema";

export type Role = "customer" | "admin";
/** Customers log in through Clerk. Only the admin has an email and password here. */
export type CurrentUser = { id: string; name: string; email: string | null; role: Role };

/** The admin's login lasts this long. Customer sessions are managed by Clerk. */
export const SESSION_DAYS = 30;

const nameInput = z.string().trim().min(2, "Enter your name.").max(80, "Name is too long.");

const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");

/** Counts one use. Throws if the limit for this window is already used up. */
async function useLimit(key: string, max: number, windowMinutes: number, message: string): Promise<void> {
  const expired = sql`${rateLimits.windowStart} < now() - make_interval(mins => ${windowMinutes}::int)`;
  const [row] = await getDb()
    .insert(rateLimits)
    .values({ key, count: 1, windowStart: sql`now()` })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`CASE WHEN ${expired} THEN 1 ELSE ${rateLimits.count} + 1 END`,
        windowStart: sql`CASE WHEN ${expired} THEN now() ELSE ${rateLimits.windowStart} END`,
      },
    })
    .returning({ count: rateLimits.count });
  if ((row?.count ?? 0) > max) throw new AppError(message);
}

/**
 * Finds the shop's own customer record for a Clerk user, creating it on their
 * first visit. Orders, the cart and payment screenshots all point at this id.
 * The name is only taken from Clerk the first time, so later edits here stick.
 */
export async function findOrCreateClerkCustomer(clerkId: string, getName: () => Promise<string>): Promise<CurrentUser> {
  const db = getDb();
  const columns = { id: users.id, name: users.name, email: users.email, role: users.role };
  const [existing] = await db.select(columns).from(users).where(eq(users.clerkId, clerkId));
  if (existing) return existing;

  const name = (await getName()).trim().slice(0, 80);
  // Two first requests can arrive at once. The unique clerk_id keeps it to one record.
  await db.insert(users).values({ clerkId, name, role: "customer" }).onConflictDoNothing({ target: users.clerkId });
  const [created] = await db.select(columns).from(users).where(eq(users.clerkId, clerkId));
  if (!created) throw new Error("Customer record was not created");
  return created;
}

export async function updateName(userId: string, input: unknown): Promise<void> {
  await getDb().update(users).set({ name: nameInput.parse(input) }).where(and(eq(users.id, userId), eq(users.role, "customer")));
}

const adminEmail = z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a valid email address."));
const adminPassword = z
  .string()
  .min(10, "Password must be at least 10 characters.")
  .max(128, "Password must be at most 128 characters.");
const ADMIN_LOGIN_TRIES = 10;

/** Used only by the setup script. */
export async function createAdmin(input: { name: unknown; email: unknown; password: unknown }): Promise<string> {
  const name = nameInput.parse(input.name);
  const email = adminEmail.parse(input.email);
  const passwordHash = await hash(adminPassword.parse(input.password));
  try {
    const [admin] = await getDb()
      .insert(users)
      .values({ name, email, passwordHash, role: "admin" })
      .returning({ id: users.id });
    if (!admin) throw new Error("Admin insert returned no row");
    return admin.id;
  } catch (error) {
    if (isUniqueViolation(error)) throw new AppError("An admin already exists. To change the password, run: npm run admin:reset-password");
    throw error;
  }
}

/** Used only by the setup script. Also signs the admin out everywhere. */
export async function resetAdminPassword(password: unknown): Promise<string> {
  const passwordHash = await hash(adminPassword.parse(password));
  return getDb().transaction(async (tx) => {
    const [admin] = await tx
      .update(users)
      .set({ passwordHash })
      .where(eq(users.role, "admin"))
      .returning({ id: users.id, email: users.email });
    if (!admin?.email) throw new AppError("There is no admin yet. Run: npm run admin:create");
    await tx.delete(sessions).where(eq(sessions.userId, admin.id));
    await tx.delete(rateLimits).where(eq(rateLimits.key, `admin-login:${admin.email}`));
    return admin.email;
  });
}

// Checked when the email is unknown, so response time does not reveal the admin's email.
let dummyHash: Promise<string> | undefined;

/** The admin's email and password login. Returns the admin's user id. */
export async function verifyAdminLogin(input: { email: unknown; password: unknown }): Promise<string> {
  const email = adminEmail.parse(input.email);
  const password = z.string().min(1, "Enter your password.").max(128).parse(input.password);
  const key = `admin-login:${email}`;
  // Counted before the check, so parallel guesses are limited too.
  await useLimit(key, ADMIN_LOGIN_TRIES, 15, "Too many attempts. Please try again in 15 minutes.");

  const [admin] = await getDb()
    .select({ id: users.id, passwordHash: users.passwordHash })
    .from(users)
    .where(and(eq(users.email, email), eq(users.role, "admin")));
  dummyHash ??= hash(randomBytes(16).toString("hex"));
  const matches = await verify(admin?.passwordHash ?? (await dummyHash), password);
  if (!admin || !matches) throw new AppError("Wrong email or password.");

  await getDb().delete(rateLimits).where(eq(rateLimits.key, key));
  return admin.id;
}

export const SETUP_LINK_MINUTES = 30;

/** Replaces any earlier link, so only the newest one works. */
async function issueSetupToken(tx: Executor, userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await tx.delete(adminSetupTokens).where(eq(adminSetupTokens.userId, userId));
  await tx.insert(adminSetupTokens).values({
    tokenHash: sha256(token),
    userId,
    expiresAt: new Date(Date.now() + SETUP_LINK_MINUTES * 60_000),
  });
  return token;
}

/**
 * Used only by the setup script. Creates the admin with a random password that
 * nobody knows, and returns a one-time token for choosing the real one.
 */
export async function createAdminWithSetupLink(input: { name: unknown; email: unknown }): Promise<string> {
  const name = nameInput.parse(input.name);
  const email = adminEmail.parse(input.email);
  const passwordHash = await hash(randomBytes(32).toString("hex"));
  try {
    return await getDb().transaction(async (tx) => {
      const [admin] = await tx.insert(users).values({ name, email, passwordHash, role: "admin" }).returning({ id: users.id });
      if (!admin) throw new Error("Admin insert returned no row");
      return issueSetupToken(tx, admin.id);
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError("An admin already exists. To set a new password, run: npm run admin:reset-password");
    }
    throw error;
  }
}

/** Used only by the setup script, for a forgotten password. The old password keeps working until the link is used. */
export async function issueAdminSetupLink(): Promise<{ email: string; token: string }> {
  return getDb().transaction(async (tx) => {
    const [admin] = await tx.select({ id: users.id, email: users.email }).from(users).where(eq(users.role, "admin"));
    if (!admin?.email) throw new AppError("There is no admin yet. Run: npm run admin:create");
    return { email: admin.email, token: await issueSetupToken(tx, admin.id) };
  });
}

/** True while the link can still be used, so the page can say so before asking for a password. */
export async function isSetupTokenValid(token: string): Promise<boolean> {
  const [row] = await getDb()
    .select({ userId: adminSetupTokens.userId })
    .from(adminSetupTokens)
    .where(and(eq(adminSetupTokens.tokenHash, sha256(token)), gt(adminSetupTokens.expiresAt, new Date())));
  return Boolean(row);
}

/** Sets the admin's password from a one-time link and signs them out everywhere else. Returns the admin id. */
export async function completeAdminSetup(input: { token: unknown; password: unknown; repeated: unknown }): Promise<string> {
  const token = z.string().min(20).max(100).parse(input.token);
  const password = adminPassword.parse(input.password);
  if (password !== input.repeated) throw new AppError("The two passwords do not match.");
  const passwordHash = await hash(password);

  return getDb().transaction(async (tx) => {
    const [link] = await tx
      .delete(adminSetupTokens)
      .where(and(eq(adminSetupTokens.tokenHash, sha256(token)), gt(adminSetupTokens.expiresAt, new Date())))
      .returning({ userId: adminSetupTokens.userId });
    if (!link) throw new AppError("This link has expired or was already used. Ask for a new one with: npm run admin:reset-password");
    const [admin] = await tx
      .update(users)
      .set({ passwordHash })
      .where(and(eq(users.id, link.userId), eq(users.role, "admin")))
      .returning({ id: users.id, email: users.email });
    if (!admin) throw new AppError("This link is not valid.");
    await tx.delete(sessions).where(eq(sessions.userId, admin.id));
    await tx.delete(rateLimits).where(eq(rateLimits.key, `admin-login:${admin.email}`));
    return admin.id;
  });
}

export async function adminExists(): Promise<boolean> {
  const rows = await getDb().select({ id: users.id }).from(users).where(eq(users.role, "admin")).limit(1);
  return rows.length > 0;
}

export async function createSession(userId: string): Promise<{ token: string; expiresAt: Date }> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  const db = getDb();
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  await db.insert(sessions).values({ tokenHash: sha256(token), userId, expiresAt });
  return { token, expiresAt };
}

export async function findSessionUser(token: string): Promise<CurrentUser | null> {
  const [user] = await getDb()
    .select({ id: users.id, name: users.name, email: users.email, role: users.role })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, sha256(token)), gt(sessions.expiresAt, new Date())));
  return user ?? null;
}

export async function deleteSession(token: string): Promise<void> {
  await getDb().delete(sessions).where(eq(sessions.tokenHash, sha256(token)));
}
