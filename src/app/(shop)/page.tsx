import Link from "next/link";
import { Aurora, Icon, type IconName } from "@/components/icons";
import { ProductCard, type Shopper } from "@/components/product-card";
import { EmptyState, Pager, StoredImage } from "@/components/ui";
import { getCurrentUser } from "@/modules/auth";
import { listCategoriesCached, listProductsCached } from "@/modules/catalog";
import { getSettingsCached } from "@/modules/settings";
import { formatPaise } from "@/shared/format";
import { pageNumber, single, type SearchParams } from "@/shared/request";

type HeroProduct = { id: string; name: string; pricePaise: number; imageId: string | null };

// Cards stacked at different angles on the right of the hero.
const FLOATING = [
  "right-[34%] top-[8%] -rotate-6",
  "right-[4%] top-[2%] rotate-6 [animation-delay:-4s]",
  "right-[18%] top-[46%] rotate-2 [animation-delay:-8s]",
];

function Hero({ products, upiReady }: { products: HeroProduct[]; upiReady: boolean }) {
  return (
    <section className="relative isolate overflow-hidden rounded-[2rem] bg-brand-dark px-6 py-12 text-white sm:px-12 sm:py-16 lg:min-h-[32rem] lg:py-20">
      <Aurora />
      <div className="relative z-10 max-w-xl space-y-6">
        <span className="eyebrow rise glass-dark text-lime">
          <Icon name="spark" className="size-4" /> Herbal care, made simple
        </span>
        <h1 className="rise font-display text-5xl leading-[0.95] font-extrabold tracking-tighter text-balance text-white sm:text-6xl lg:text-7xl" style={{ ["--d" as string]: "80ms" }}>
          Nature&apos;s goodness,{" "}
          <span className="relative whitespace-nowrap text-lime">
            delivered
            <svg aria-hidden="true" viewBox="0 0 200 12" className="absolute -bottom-2 left-0 w-full" preserveAspectRatio="none">
              <path d="M2 9c40-6 90-8 196-3" stroke="currentColor" strokeWidth="4" fill="none" strokeLinecap="round" />
            </svg>
          </span>
          .
        </h1>
        <p className="rise max-w-md text-lg text-white/80" style={{ ["--d" as string]: "160ms" }}>
          Every product shows its ingredients, how to use it, warnings and expiry date, before you buy.
        </p>
        <div className="rise flex flex-wrap gap-3" style={{ ["--d" as string]: "240ms" }}>
          <a href="#products" className="btn btn-lime text-base">Shop now <Icon name="arrow" /></a>
          <Link href="/orders" className="btn glass-dark text-white shadow-none hover:bg-white/20">
            <Icon name="truck" /> Track an order
          </Link>
        </div>
        <ul className="rise flex flex-wrap gap-x-5 gap-y-2 pt-2 text-sm font-semibold text-white/80" style={{ ["--d" as string]: "320ms" }}>
          <li className="flex items-center gap-2"><Icon name="cash" className="size-4 text-lime" /> Cash on delivery</li>
          {upiReady && <li className="flex items-center gap-2"><Icon name="qr" className="size-4 text-lime" /> UPI payments</li>}
          <li className="flex items-center gap-2"><Icon name="shield" className="size-4 text-lime" /> Batch and expiry shown</li>
        </ul>
      </div>

      {products.length > 0 && (
        <div aria-hidden="true" className="absolute inset-y-0 right-0 hidden w-[46%] lg:block">
          {products.slice(0, 3).map((product, index) => (
            <div
              key={product.id}
              className={`glass-dark absolute w-52 animate-float rounded-3xl p-2.5 shadow-lift ${FLOATING[index]}`}
            >
              <StoredImage id={product.imageId} alt="" className="aspect-square w-full rounded-2xl object-cover" />
              <div className="flex items-center justify-between gap-2 px-1 pt-2.5">
                <p className="line-clamp-1 text-sm font-bold">{product.name}</p>
                <p className="rounded-full bg-lime px-2 py-0.5 text-xs font-extrabold text-brand-dark">{formatPaise(product.pricePaise)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function Marquee({ items }: { items: string[] }) {
  const row = [...items, ...items];
  return (
    <div className="relative -mx-4 overflow-hidden py-1 [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)] sm:mx-0">
      <ul className="flex w-max animate-marquee gap-3 hover:[animation-play-state:paused]">
        {row.map((text, index) => (
          <li key={index} aria-hidden={index >= items.length} className="flex items-center gap-3 rounded-full bg-white px-5 py-3 font-display text-lg font-bold whitespace-nowrap shadow-soft ring-1 ring-line">
            <Icon name="leaf" className="size-5 text-brand" /> {text}
          </li>
        ))}
      </ul>
    </div>
  );
}

const TILE_STYLES = [
  "bg-brand-dark text-white",
  "bg-lime text-brand-dark",
  "bg-accent-soft text-orange-900",
  "bg-white text-ink ring-1 ring-line",
  "bg-sky-100 text-sky-950",
  "bg-violet-100 text-violet-950",
];

type Tile =
  | { kind: "category"; name: string }
  | { kind: "all" }
  | { kind: "info"; icon: IconName; title: string; text: string };

/**
 * The first category gets a big tile. The other tiles fill the grid with more
 * categories, then an All products tile, then short facts about the shop, so
 * the grid looks full even when there are only one or two categories.
 */
function CategoryBento({ categories, link, upiReady }: { categories: string[]; link: (name?: string) => string; upiReady: boolean }) {
  const [first, ...rest] = categories.slice(0, 6);
  const facts: Tile[] = [
    { kind: "info", icon: "cash", title: "Cash on delivery", text: "Pay when it arrives" },
    ...(upiReady ? [{ kind: "info", icon: "qr", title: "UPI QR", text: "Scan and pay" } as Tile] : []),
    { kind: "info", icon: "shield", title: "Batch and expiry", text: "Shown on every product" },
    { kind: "info", icon: "truck", title: "Track orders", text: "Every step, live" },
  ];
  const small: Tile[] = [...rest.map((name): Tile => ({ kind: "category", name })), { kind: "all" }];
  // Four small tiles fill the space beside the big one. Add facts until the row is complete.
  for (const fact of facts) {
    if (small.length >= 4 && small.length % 4 === 0) break;
    small.push(fact);
  }

  const tileClass = "rise group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl p-5 shadow-soft transition duration-300";
  return (
    <section aria-labelledby="categories" className="space-y-5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow bg-brand-soft text-brand-dark">Browse</p>
          <h2 id="categories" className="mt-3 text-3xl sm:text-4xl">Shop by category</h2>
        </div>
        <Link className="link hidden text-sm sm:block" href={link()}>See everything</Link>
      </div>
      <ul className="grid auto-rows-[9rem] grid-cols-2 gap-3 sm:auto-rows-[10rem] md:grid-cols-4">
        {first && (
          <li className="col-span-2 row-span-2">
            <Link href={link(first)} className={`${tileClass} bg-brand-dark text-white hover:-translate-y-1 hover:shadow-lift`}>
              <Aurora className="opacity-70" />
              <Icon name="leaf" className="relative size-12 text-lime transition duration-500 group-hover:rotate-12" />
              <span className="relative flex items-end justify-between gap-3">
                <span>
                  <span className="text-sm font-bold text-lime">Featured category</span>
                  <span className="block font-display text-4xl font-bold wrap-anywhere sm:text-5xl">{first}</span>
                </span>
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-lime text-brand-dark transition group-hover:translate-x-1">
                  <Icon name="arrow" className="size-5" />
                </span>
              </span>
            </Link>
          </li>
        )}
        {small.map((tile, index) => {
          const style = { ["--d" as string]: `${(index + 1) * 70}ms` };
          if (tile.kind === "info") {
            return (
              <li key={tile.title}>
                <div className={`${tileClass} bg-white ring-1 ring-line`} style={style}>
                  <span className="icon-tile"><Icon name={tile.icon} /></span>
                  <span>
                    <span className="block font-display text-lg font-bold">{tile.title}</span>
                    <span className="text-sm text-muted">{tile.text}</span>
                  </span>
                </div>
              </li>
            );
          }
          const isAll = tile.kind === "all";
          return (
            <li key={isAll ? "all" : tile.name}>
              <Link
                href={link(isAll ? undefined : tile.name)}
                className={`${tileClass} hover:-translate-y-1 hover:shadow-lift ${isAll ? "bg-lime text-brand-dark" : TILE_STYLES[(index % (TILE_STYLES.length - 1)) + 1]}`}
                style={style}
              >
                <Icon name={isAll ? "grid" : "leaf"} className="size-7 opacity-80 transition duration-500 group-hover:rotate-12" />
                <span className="flex items-end justify-between gap-3">
                  <span className="font-display text-xl font-bold wrap-anywhere">{isAll ? "All products" : tile.name}</span>
                  <Icon name="arrow" className="size-5 shrink-0 transition group-hover:translate-x-1" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const STEPS: { icon: IconName; title: string; text: string }[] = [
  { icon: "search", title: "Find what you need", text: "Read the ingredients, directions and warnings for each product." },
  { icon: "cart", title: "Order in a minute", text: "Log in with Google or your email, then pay by cash on delivery or UPI." },
  { icon: "truck", title: "Track it to your door", text: "See every step of your order and buy again in one tap." },
];

function HowItWorks() {
  return (
    <section aria-labelledby="how" className="grid gap-4 rounded-[2rem] bg-white p-6 shadow-soft ring-1 ring-line sm:p-10 lg:grid-cols-[1fr_2fr] lg:gap-10">
      <div>
        <p className="eyebrow bg-accent-soft text-orange-900">How it works</p>
        <h2 id="how" className="mt-3 text-3xl sm:text-4xl">Three steps. That&apos;s it.</h2>
      </div>
      <ol className="grid gap-4 sm:grid-cols-3">
        {STEPS.map((step, index) => (
          <li key={step.title} className="relative rounded-3xl bg-surface p-5">
            <span className="font-display text-6xl leading-none font-extrabold text-brand/15">0{index + 1}</span>
            <span className="icon-tile absolute top-5 right-5 bg-white"><Icon name={step.icon} /></span>
            <h3 className="mt-4 font-sans text-base font-bold">{step.title}</h3>
            <p className="mt-1 text-sm text-muted">{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default async function HomePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const search = single(params.search);
  const category = single(params.category);
  const page = pageNumber(params.page);
  const [{ items, hasMore }, categories, settings, user] = await Promise.all([
    listProductsCached({ search, category, page }),
    listCategoriesCached(),
    getSettingsCached(),
    getCurrentUser(),
  ]);
  const isFiltered = Boolean(search || category);
  const isLanding = !isFiltered && page === 1;
  const shopper: Shopper = user?.role === "customer" ? "customer" : user ? "admin" : "guest";
  const upiReady = settings.qrImageId !== null;

  const categoryLink = (name?: string) => {
    const query = new URLSearchParams();
    if (search) query.set("search", search);
    if (name) query.set("category", name);
    return query.size > 0 ? `/?${query}#products` : "/#products";
  };

  return (
    <div className="space-y-14 sm:space-y-20">
      {isLanding && (
        <div className="space-y-6">
          <Hero products={items.filter((product) => product.imageId && product.stock > 0)} upiReady={upiReady} />
          <Marquee
            items={[
              "Cash on delivery",
              ...(upiReady ? ["Pay by UPI QR"] : []),
              "Ingredients on every product",
              "Batch number and expiry shown",
              "Track every order",
              "Buy again in one tap",
            ]}
          />
        </div>
      )}

      {isLanding && categories.length > 0 && <CategoryBento categories={categories} link={categoryLink} upiReady={upiReady} />}

      <section id="products" className="scroll-mt-36 space-y-6 md:scroll-mt-28">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow bg-lime text-brand-dark">{isFiltered ? "Results" : "Fresh picks"}</p>
            <h2 className="mt-3 text-3xl wrap-anywhere sm:text-4xl">
              {search ? `“${search}”` : (category ?? "All products")}
            </h2>
          </div>
          {isFiltered && <Link className="btn btn-outline btn-sm rounded-full" href="/#products">Clear filters</Link>}
        </div>

        {categories.length > 0 && (
          <nav aria-label="Categories" className="scroll-row -mx-4 gap-2 px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            <Link className="chip" href={categoryLink()} aria-current={category ? undefined : "true"}>All</Link>
            {categories.map((name) => (
              <Link key={name} className="chip" href={categoryLink(name)} aria-current={category === name ? "true" : undefined}>{name}</Link>
            ))}
          </nav>
        )}

        {items.length === 0 ? (
          <EmptyState icon="search" title={isFiltered ? "Nothing found" : "Products are coming soon"}>
            <p className="text-muted">{isFiltered ? "Try another word or category." : "Please check back later."}</p>
            {isFiltered && <Link className="btn" href="/">Show all products</Link>}
          </EmptyState>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
            {items.map((product, index) => (
              <li key={product.id}><ProductCard product={product} shopper={shopper} index={index} /></li>
            ))}
          </ul>
        )}
        <Pager path="/" query={{ search, category }} page={page} hasMore={hasMore} />
      </section>

      {isLanding && <HowItWorks />}
    </div>
  );
}
