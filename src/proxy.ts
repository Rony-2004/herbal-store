import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";

const clerk = clerkMiddleware();
const isClerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY);

/**
 * Lets pages read the Clerk login. Pages still decide who may see them, with
 * requireCustomer and requireAdmin. Until the Clerk keys are set, it does nothing,
 * so the shop keeps working while you set Clerk up.
 */
export default function proxy(request: NextRequest, event: NextFetchEvent) {
  return isClerkConfigured ? clerk(request, event) : NextResponse.next();
}

export const config = {
  matcher: [
    // Every page, except Next.js files and static files such as images and fonts.
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // API routes always run it.
    "/(api|trpc)(.*)",
  ],
};
