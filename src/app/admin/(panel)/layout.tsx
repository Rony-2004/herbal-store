import Link from "next/link";
import type { ReactNode } from "react";
import { AdminNavLink } from "@/components/client-ui";
import { Icon, Logo } from "@/components/icons";
import { requireAdmin } from "@/modules/auth";
import { getSettingsCached } from "@/modules/settings";
import { adminLogoutAction } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin panel", robots: { index: false } };

const footerItem =
  "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-sm font-bold whitespace-nowrap text-muted hover:bg-surface hover:text-ink lg:px-4";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  const settings = await getSettingsCached();

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_1fr]">
      <header className="border-b border-line bg-white p-4 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-r lg:border-b-0 lg:p-5">
        <div className="flex items-center justify-between gap-3">
          <Link href="/admin" className="min-w-0"><Logo name={settings.shopName} /></Link>
          <span className="badge bg-ink text-white lg:hidden">Admin</span>
        </div>
        <nav aria-label="Admin" className="scroll-row mt-4 gap-1 lg:mt-8 lg:flex-col">
          <AdminNavLink href="/admin" icon="box" label="Orders" matches={["/admin/orders"]} />
          <AdminNavLink href="/admin/products" icon="leaf" label="Products" matches={["/admin/products"]} />
          <AdminNavLink href="/admin/settings" icon="settings" label="Settings" matches={["/admin/settings"]} />
        </nav>
        <div className="mt-2 flex border-t border-line pt-2 lg:mt-auto lg:flex-col lg:pt-4">
          <p className="hidden px-4 pb-2 text-xs text-muted wrap-anywhere lg:block">Admin: {admin.name || admin.email}</p>
          <Link className={footerItem} href="/"><Icon name="shop" /> View shop</Link>
          <form action={adminLogoutAction}>
            <button className={footerItem} type="submit"><Icon name="logout" /> Log out</button>
          </form>
        </div>
      </header>
      <main className="page min-w-0">{children}</main>
    </div>
  );
}
