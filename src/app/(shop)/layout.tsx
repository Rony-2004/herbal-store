import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { BottomNav, HeaderSearch } from "@/components/client-ui";
import { Aurora, Icon, Logo } from "@/components/icons";
import { getCurrentUser } from "@/modules/auth";
import { countCartItems } from "@/modules/cart";
import { getSettingsCached } from "@/modules/settings";

// Every page depends on the signed-in user and live stock.
export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: (await getSettingsCached()).shopName };
}

const navItem = "flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-bold transition-colors hover:bg-brand-soft hover:text-brand-dark";

export default async function ShopLayout({ children }: { children: ReactNode }) {
  const [user, settings] = await Promise.all([getCurrentUser(), getSettingsCached()]);
  const isCustomer = user?.role === "customer";
  const cartCount = isCustomer ? await countCartItems(user.id) : 0;
  const accountHref = user?.role === "admin" ? "/admin" : user ? "/account" : "/login";
  const year = new Date().getFullYear();

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="btn sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50">Skip to content</a>

      <header className="sticky top-0 z-20 px-3 pt-3 sm:px-6">
        <div className="glass mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 gap-y-3 rounded-3xl px-3 py-2.5 sm:px-4">
          <Link href="/" className="min-w-0"><Logo name={settings.shopName} /></Link>
          <div className="order-last w-full md:order-none md:w-auto md:flex-1">
            <Suspense fallback={<div className="h-12" />}><HeaderSearch /></Suspense>
          </div>
          <nav aria-label="Account" className="ml-auto flex items-center gap-1">
            {isCustomer && <Link className={`${navItem} hidden md:flex`} href="/orders"><Icon name="box" /> Orders</Link>}
            {user?.role === "admin" ? (
              <Link className={navItem} href="/admin"><Icon name="settings" /> Admin</Link>
            ) : user ? (
              <Link className={`${navItem} hidden md:flex`} href="/account"><Icon name="user" /> {user.name || "Account"}</Link>
            ) : (
              <Link className="btn btn-sm rounded-full" href="/login">Log in</Link>
            )}
            {isCustomer && (
              <Link className="btn btn-sm ml-1 hidden rounded-full md:inline-flex" href="/cart">
                <Icon name="cart" /> Cart
                {cartCount > 0 && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-lime px-1.5 text-xs text-brand-dark">{cartCount}</span>}
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main id="main" className="page flex-1 pb-32 md:pb-12">{children}</main>

      <footer className="relative mx-3 mb-28 overflow-hidden rounded-[2rem] bg-brand-dark text-white sm:mx-6 md:mb-6">
        <Aurora className="opacity-60" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-6 py-12 sm:px-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="space-y-4">
            <Logo name={settings.shopName} light />
            <p className="max-w-sm text-white/75">
              Herbal products with clear ingredients, directions and expiry dates, delivered to your door.
            </p>
          </div>
          <nav aria-label="Shop" className="space-y-3 text-sm font-semibold">
            <p className="text-xs font-bold tracking-widest text-lime uppercase">Shop</p>
            <Link className="block text-white/80 hover:text-white" href="/#products">All products</Link>
            <Link className="block text-white/80 hover:text-white" href="/cart">Cart</Link>
            <Link className="block text-white/80 hover:text-white" href="/orders">My orders</Link>
          </nav>
          <div className="space-y-3 text-sm">
            <p className="text-xs font-bold tracking-widest text-lime uppercase">Please note</p>
            <p className="text-white/75">
              Read the label and warnings before use. If you are pregnant, take medicines or have a health condition, ask a doctor first.
            </p>
          </div>
        </div>
        <div className="relative border-t border-white/10 px-6 py-5 text-center text-xs text-white/60 sm:px-10">
          © {year} {settings.shopName}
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
