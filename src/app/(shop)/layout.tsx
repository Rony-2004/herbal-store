import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { BottomNav, HeaderSearch } from "@/components/client-ui";
import { Icon, Logo } from "@/components/icons";
import { getCurrentUser } from "@/modules/auth";
import { countCartItems } from "@/modules/cart";
import { getSettings } from "@/modules/settings";

// Every page depends on the signed-in user and live stock.
export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: (await getSettings()).shopName };
}

const navItem = "flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold hover:bg-surface";

export default async function ShopLayout({ children }: { children: ReactNode }) {
  const [user, settings] = await Promise.all([getCurrentUser(), getSettings()]);
  const isCustomer = user?.role === "customer";
  const cartCount = isCustomer ? await countCartItems(user.id) : 0;
  const accountHref = user?.role === "admin" ? "/admin" : user ? "/account" : "/login";

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="btn sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50">Skip to content</a>
      <header className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
          <Link href="/" className="min-w-0"><Logo name={settings.shopName} /></Link>
          <div className="order-last w-full md:order-none md:w-auto md:flex-1">
            <Suspense fallback={<div className="h-12" />}><HeaderSearch /></Suspense>
          </div>
          <nav aria-label="Account" className="ml-auto flex items-center gap-1">
            {isCustomer && (
              <Link className={`${navItem} hidden md:flex`} href="/orders"><Icon name="box" /> My orders</Link>
            )}
            {user?.role === "admin" ? (
              <Link className={navItem} href="/admin"><Icon name="settings" /> Admin panel</Link>
            ) : user ? (
              <Link className={`${navItem} hidden md:flex`} href="/account"><Icon name="user" /> {user.name || "Account"}</Link>
            ) : (
              <Link className="btn btn-sm" href="/login">Log in</Link>
            )}
            {isCustomer && (
              <Link className="btn btn-sm ml-1 hidden md:inline-flex" href="/cart">
                <Icon name="cart" /> Cart
                {cartCount > 0 && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-white px-1.5 text-xs text-brand">{cartCount}</span>}
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main id="main" className="page flex-1 pb-28 md:pb-8">{children}</main>

      <footer className="hidden border-t border-line bg-white md:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 py-8">
          <Logo name={settings.shopName} />
          <p className="max-w-md text-sm text-muted">
            Read the label and warnings before use. If you are pregnant, take medicines or have a health condition, ask a doctor first.
          </p>
        </div>
      </footer>

      <BottomNav
        items={[
          { href: "/", icon: "home", label: "Home" },
          { href: "/orders", icon: "box", label: "Orders", matches: ["/orders/"] },
          { href: "/cart", icon: "cart", label: "Cart", count: cartCount, matches: ["/checkout"] },
          { href: accountHref, icon: "user", label: user ? "Account" : "Log in", matches: ["/login", "/sign-up"] },
        ]}
      />
    </div>
  );
}
