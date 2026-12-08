import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Icon, Logo } from "@/components/icons";
import { Field, Notice } from "@/components/ui";
import { isSetupTokenValid } from "@/modules/auth";
import { getSettingsCached } from "@/modules/settings";
import { single, type SearchParams } from "@/shared/request";
import { completeSetupAction } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Set admin password", robots: { index: false }, referrer: "no-referrer" as const };

export default async function AdminSetupPage({ searchParams }: { searchParams: SearchParams }) {
  const token = single((await searchParams).token) ?? "";
  const [isValid, { shopName }] = await Promise.all([
    token.length >= 20 && token.length <= 100 ? isSetupTokenValid(token) : false,
    getSettingsCached(),
  ]);

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center"><Logo name={shopName} /></div>
        <div className="card space-y-6 p-6 sm:p-8">
          <span className="grid size-14 place-items-center rounded-2xl bg-ink text-white"><Icon name="shield" className="size-7" /></span>
          {isValid ? (
            <>
              <div>
                <h1>Choose your admin password</h1>
                <p className="mt-2 text-muted">Use at least 10 characters. You will use it with your email at /admin/login.</p>
              </div>
              <ActionForm action={completeSetupAction.bind(null, token)} submitLabel="Save password and log in" buttonClassName="btn w-full">
                <Field label="New password" name="password" type="password" autoComplete="new-password" minLength={10} maxLength={128} required autoFocus />
                <Field label="Type it again" name="repeated" type="password" autoComplete="new-password" minLength={10} maxLength={128} required />
              </ActionForm>
            </>
          ) : (
            <>
              <h1>This link does not work</h1>
              <Notice tone="red" icon="alert">
                <p>It has expired, was already used, or was copied wrongly. Links work for 30 minutes and only once.</p>
              </Notice>
              <p className="text-sm text-muted">
                To get a new link, run <code className="rounded bg-surface px-1.5 py-0.5 font-bold text-ink">npm run admin:reset-password</code>.
              </p>
              <Link className="btn btn-outline w-full" href="/admin/login">Go to admin login</Link>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
