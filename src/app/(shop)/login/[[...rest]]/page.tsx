import { SignIn } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import { AuthPanel, ClerkNotSetUp } from "@/components/auth-panel";
import { getCurrentUser, isClerkConfigured, safeNextPath } from "@/modules/auth";
import { getSettingsCached } from "@/modules/settings";
import { single, type SearchParams } from "@/shared/request";

/** Customer login: Google or a 6-digit code by email, handled by Clerk. */
export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  // Clerk adds redirect_url itself. Our own links use next.
  const requested = safeNextPath(single(params.next)) ?? safeNextPath(single(params.redirect_url));
  const next = requested && !requested.startsWith("/admin") ? requested : "/";
  const user = await getCurrentUser();
  if (user?.role === "customer") redirect(next);
  if (user?.role === "admin") redirect("/admin");
  const { shopName } = await getSettingsCached();

  return (
    <AuthPanel shopName={shopName}>
      {isClerkConfigured() ? (
        <SignIn path="/login" routing="path" signUpUrl="/sign-up" forceRedirectUrl={next} signUpForceRedirectUrl={next} />
      ) : (
        <ClerkNotSetUp />
      )}
    </AuthPanel>
  );
}
