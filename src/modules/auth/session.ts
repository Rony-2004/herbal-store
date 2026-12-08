import { auth, currentUser } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createSession, deleteSession, findOrCreateClerkCustomer, findSessionUser, type CurrentUser } from "./service";

/** The admin's own login cookie. Customers are signed in by Clerk instead. */
const ADMIN_COOKIE = "herbal_session";

/** False until the Clerk keys are in .env. The shop and admin panel still work, but customers cannot log in. */
export const isClerkConfigured = (): boolean =>
  Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY);

/** Admin only: starts an admin session after the email and password are checked. */
export async function signIn(userId: string): Promise<void> {
  const jar = await cookies();
  const previous = jar.get(ADMIN_COOKIE)?.value;
  if (previous) await deleteSession(previous);
  const { token, expiresAt } = await createSession(userId);
  jar.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

/** Admin only. Customers sign out through Clerk's sign-out button. */
export async function signOut(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(ADMIN_COOKIE)?.value;
  if (token) await deleteSession(token);
  jar.delete(ADMIN_COOKIE);
}

function displayName(user: Awaited<ReturnType<typeof currentUser>>): string {
  if (!user) return "";
  const full = [user.firstName, user.lastName].filter(Boolean).join(" ");
  return full || user.username || "";
}

/** Cached per request, so the layout and the page share one lookup. The admin login wins if both exist. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  const admin = token ? await findSessionUser(token) : null;
  if (admin) return admin;

  if (!isClerkConfigured()) return null;
  const { userId } = await auth();
  if (!userId) return null;
  // Clerk's profile is only fetched the first time, to fill in the name.
  return findOrCreateClerkCustomer(userId, async () => displayName(await currentUser()));
});

/** Only same-site paths, so a crafted link cannot send people to another website. */
export function safeNextPath(value: unknown): string | null {
  return typeof value === "string" && /^\/(?![/\\])/.test(value) ? value : null;
}

// Every protected page and action calls one of these. A layout check alone is
// not enough, because actions can be called without rendering the layout.
export async function requireCustomer(next?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (user?.role !== "customer") redirect(next ? `/login?${new URLSearchParams({ next })}` : "/login");
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (user?.role !== "admin") redirect("/admin/login");
  return user;
}
