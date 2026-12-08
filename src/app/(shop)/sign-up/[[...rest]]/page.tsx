import { SignUp } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import { AuthPanel, ClerkNotSetUp } from "@/components/auth-panel";
import { getCurrentUser, isClerkConfigured, safeNextPath } from "@/modules/auth";
import { getSettingsCached } from "@/modules/settings";
import { single, type SearchParams } from "@/shared/request";

export default async function SignUpPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const requested = safeNextPath(single(params.next)) ?? safeNextPath(single(params.redirect_url));
  const next = requested && !requested.startsWith("/admin") ? requested : "/";
  const user = await getCurrentUser();
  if (user?.role === "customer") redirect(next);
  if (user?.role === "admin") redirect("/admin");
  const { shopName } = await getSettingsCached();

  return (
    <AuthPanel shopName={shopName}>
      {isClerkConfigured() ? (
        <SignUp path="/sign-up" routing="path" signInUrl="/login" forceRedirectUrl={next} signInForceRedirectUrl={next} />
      ) : (
        <ClerkNotSetUp />
      )}
    </AuthPanel>
  );
}
