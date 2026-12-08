import Link from "next/link";
import { HeroArt, Icon, type IconName } from "@/components/icons";
import { ProductCard, type Shopper } from "@/components/product-card";
import { EmptyState, Pager } from "@/components/ui";
import { getCurrentUser } from "@/modules/auth";
import { listCategories, listProducts } from "@/modules/catalog";
import { getSettings } from "@/modules/settings";
import { pageNumber, single, type SearchParams } from "@/shared/request";

// A fixed set of soft colours, picked by position, keeps category tiles varied but calm.
const TILE_COLOURS = ["bg-brand-soft text-brand", "bg-accent-soft text-accent", "bg-sky-50 text-sky-700", "bg-violet-50 text-violet-700", "bg-amber-50 text-amber-700", "bg-rose-50 text-rose-700"];

function Banner({ upiReady }: { upiReady: boolean }) {
  const perks: { icon: IconName; text: string }[] = [
    { icon: "cash", text: "Cash on delivery" },
    ...(upiReady ? [{ icon: "qr" as const, text: "UPI payments" }] : []),
    { icon: "shield", text: "Batch and expiry shown" },
  ];
  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand to-brand-dark px-6 py-8 sm:px-10 sm:py-12">
      <HeroArt className="pointer-events-none absolute right-6 bottom-0 hidden w-80 sm:block md:w-96" />
      <div className="relative max-w-md space-y-4">
        <h1 className="text-3xl text-balance text-white sm:text-4xl">Herbal care, delivered to your door</h1>
        <p className="max-w-xs text-white/85 sm:max-w-sm">Ingredients, directions and warnings on every product.</p>
        <a href="#products" className="btn btn-accent">Shop now <Icon name="arrow" /></a>
      </div>
      <ul className="relative mt-8 flex flex-wrap gap-2">
        {perks.map((perk) => (
          <li key={perk.text} className="flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold text-white backdrop-blur">
            <Icon name={perk.icon} className="size-4" /> {perk.text}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function HomePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const search = single(params.search);
  const category = single(params.category);
  const page = pageNumber(params.page);
  const [{ items, hasMore }, categories, settings, user] = await Promise.all([
    listProducts({ search, category, page }),
    listCategories(),
    getSettings(),
    getCurrentUser(),
  ]);
  const isFiltered = Boolean(search || category);
  const shopper: Shopper = user?.role === "customer" ? "customer" : user ? "admin" : "guest";

  const categoryLink = (name?: string) => {
    const query = new URLSearchParams();
    if (search) query.set("search", search);
    if (name) query.set("category", name);
    return query.size > 0 ? `/?${query}#products` : "/#products";
  };

  return (
    <div className="space-y-8">
      {!isFiltered && page === 1 && <Banner upiReady={settings.qrImageId !== null} />}

      {categories.length > 0 && (
        <section aria-labelledby="categories" className="space-y-3">
          <h2 id="categories" className="text-xl">Shop by category</h2>
          <nav aria-label="Categories" className="scroll-row -mx-4 gap-3 px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            <Link className="chip min-h-11" href={categoryLink()} aria-current={category ? undefined : "true"}>
              <Icon name="grid" className="size-4" /> All
            </Link>
            {categories.map((name, index) => (
              <Link key={name} className="chip min-h-11 pl-1.5" href={categoryLink(name)} aria-current={category === name ? "true" : undefined}>
                <span className={`grid size-7 place-items-center rounded-full ${TILE_COLOURS[index % TILE_COLOURS.length]}`}>
                  <Icon name="leaf" className="size-4" />
                </span>
                {name}
              </Link>
            ))}
          </nav>
        </section>
      )}

      <section id="products" className="scroll-mt-36 space-y-4 md:scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-xl wrap-anywhere">{search ? `Results for “${search}”` : (category ?? "All products")}</h2>
          {isFiltered && <Link className="link text-sm" href="/">Clear filters</Link>}
        </div>

        {items.length === 0 ? (
          <EmptyState icon="search" title={isFiltered ? "No products found" : "Products are coming soon"}>
            <p className="text-muted">{isFiltered ? "Try another word or category." : "Please check back later."}</p>
            {isFiltered && <Link className="btn" href="/">Show all products</Link>}
          </EmptyState>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
            {items.map((product) => (
              <li key={product.id}><ProductCard product={product} shopper={shopper} /></li>
            ))}
          </ul>
        )}
        <Pager path="/" query={{ search, category }} page={page} hasMore={hasMore} />
      </section>
    </div>
  );
}
