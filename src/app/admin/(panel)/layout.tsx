import Link from "next/link";
import type { ReactNode } from "react";
import { AdminNavLink } from "@/components/client-ui";
import { Aurora, Icon, Logo } from "@/components/icons";
import { requireAdmin } from "@/modules/auth";
import { getSettingsCached } from "@/modules/settings";
import { adminLogoutAction } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin panel", robots: { index: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  const settings = await getSettingsCached();
  const initial = (admin.name || admin.email || "A").slice(0, 1).toUpperCase();

  return (
    <div className="min-h-screen bg-surface lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <header className="relative isolate overflow-hidden bg-brand-dark p-3 text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:p-5">
        <Aurora className="opacity-50" />
        <div className="relative flex items-center justify-between gap-3 px-1">
          <Link href="/admin" className="min-w-0"><Logo name={settings.shopName} light /></Link>
          <span className="eyebrow glass-dark shrink-0 text-lime lg:hidden">Admin</span>
        </div>

        <nav aria-label="Admin" className="scroll-row relative mt-3 gap-1 lg:mt-10 lg:flex-col lg:gap-1.5">
          <p className="hidden px-4 pb-1 text-[11px] font-bold tracking-widest text-white/50 uppercase lg:block">Manage</p>
          <AdminNavLink href="/admin" icon="box" label="Orders" matches={["/admin/orders"]} />
          <AdminNavLink href="/admin/products" icon="leaf" label="Products" matches={["/admin/products"]} />
          <AdminNavLink href="/admin/settings" icon="settings" label="Settings" matches={["/admin/settings"]} />
        </nav>

        <div className="relative mt-auto hidden space-y-2 lg:block">
          <Link href="/" className="glass-dark flex min-h-11 items-center gap-3 rounded-2xl px-4 text-sm font-bold text-white/85 transition hover:bg-white/20 hover:text-white">
            <Icon name="shop" /> View shop
          </Link>
          <div className="glass-dark flex items-center gap-3 rounded-2xl p-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-lime font-display text-lg font-bold text-brand-dark">{initial}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold">{admin.name || "Admin"}</span>
              <span className="block truncate text-xs text-white/60">{admin.email}</span>
            </span>
            <form action={adminLogoutAction}>
              <button type="submit" aria-label="Log out" title="Log out" className="grid size-9 cursor-pointer place-items-center rounded-xl text-white/70 transition hover:bg-white/15 hover:text-white">
                <Icon name="logout" />
              </button>
            </form>
          </div>
        </div>

        {/* On phones the shop link and log out sit under the menu. */}
        <div className="relative mt-2 flex gap-1 border-t border-white/10 pt-2 lg:hidden">
          <Link href="/" className="flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-bold text-white/80 hover:bg-white/10"><Icon name="shop" /> View shop</Link>
          <form action={adminLogoutAction} className="ml-auto">
            <button type="submit" className="flex min-h-10 cursor-pointer items-center gap-2 rounded-xl px-3 text-sm font-bold text-white/80 hover:bg-white/10"><Icon name="logout" /> Log out</button>
          </form>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl min-w-0 px-4 py-6 sm:px-8 sm:py-10">{children}</main>
    </div>
  );
}
