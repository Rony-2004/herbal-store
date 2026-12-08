import { redirect } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Icon, Logo } from "@/components/icons";
import { Field } from "@/components/ui";
import { getCurrentUser } from "@/modules/auth";
import { getSettingsCached } from "@/modules/settings";
import { adminLoginAction } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin login", robots: { index: false } };

export default async function AdminLoginPage() {
  if ((await getCurrentUser())?.role === "admin") redirect("/admin");
  const { shopName } = await getSettingsCached();

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center"><Logo name={shopName} /></div>
        <div className="card space-y-6 p-6 sm:p-8">
          <span className="grid size-14 place-items-center rounded-2xl bg-ink text-white"><Icon name="shield" className="size-7" /></span>
          <div>
            <h1>Admin login</h1>
            <p className="mt-2 text-muted">For the shop owner only. Customers log in with their mobile number on the shop.</p>
          </div>
          <ActionForm action={adminLoginAction} submitLabel="Log in" buttonClassName="btn w-full">
            <Field label="Email" name="email" type="email" autoComplete="username" required autoFocus />
            <Field label="Password" name="password" type="password" autoComplete="current-password" required />
          </ActionForm>
        </div>
      </div>
    </main>
  );
}
