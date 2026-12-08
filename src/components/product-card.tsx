import Link from "next/link";
import { addToCartAction } from "@/app/(shop)/actions";
import { formatPaise } from "@/shared/format";
import { AddButton } from "./client-ui";
import { Icon } from "./icons";
import { StoredImage, discountPercent } from "./ui";

const LOW_STOCK = 5;

type CardProduct = {
  id: string;
  name: string;
  category: string;
  pricePaise: number;
  mrpPaise: number;
  stock: number;
  imageId: string | null;
};

/** How the + button behaves depends on who is looking. */
export type Shopper = "customer" | "guest" | "admin";

export function ProductCard({ product, shopper, index = 0 }: { product: CardProduct; shopper: Shopper; index?: number }) {
  const discount = discountPercent(product);
  const href = `/products/${product.id}`;
  const soldOut = product.stock === 0;

  return (
    <article
      className="rise group relative flex h-full flex-col rounded-[1.75rem] bg-white p-2 shadow-soft ring-1 ring-line transition duration-300 hover:-translate-y-1.5 hover:shadow-lift hover:ring-brand/30"
      style={{ ["--d" as string]: `${Math.min(index, 8) * 60}ms` }}
    >
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-soft via-white to-accent-soft">
        <Link href={href} tabIndex={-1} aria-hidden="true">
          <StoredImage
            id={product.imageId}
            alt=""
            className={`aspect-square w-full object-cover transition duration-500 group-hover:scale-110 group-hover:rotate-1 ${soldOut ? "opacity-40 grayscale" : ""}`}
          />
        </Link>
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {discount > 0 && !soldOut && (
            <span className="rounded-full bg-lime px-2.5 py-1 text-xs font-extrabold text-brand-dark shadow-soft">−{discount}%</span>
          )}
          {soldOut && <span className="rounded-full bg-ink px-2.5 py-1 text-xs font-bold text-white">Sold out</span>}
          {!soldOut && product.stock <= LOW_STOCK && (
            <span className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold text-accent backdrop-blur">Only {product.stock} left</span>
          )}
        </div>
        {/* Sits above the picture link so it stays clickable. */}
        <div className="absolute right-3 bottom-3 z-10">
          {!soldOut && shopper === "customer" && <AddButton action={addToCartAction} productId={product.id} name={product.name} />}
          {!soldOut && shopper === "guest" && (
            <Link
              href={`/login?${new URLSearchParams({ next: href })}`}
              aria-label={`Log in to add ${product.name} to cart`}
              className="grid size-12 place-items-center rounded-full bg-brand-dark text-white shadow-lift transition duration-300 hover:scale-110 hover:bg-brand"
            >
              <Icon name="plus" className="size-6" />
            </Link>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1 px-3 pt-3 pb-3">
        <p className="text-xs font-bold tracking-wide text-brand uppercase wrap-anywhere">{product.category}</p>
        <h3 className="line-clamp-2 font-sans text-sm leading-5 font-bold wrap-anywhere sm:text-base">
          <Link href={href} className="hover:text-brand">{product.name}</Link>
        </h3>
        <p className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-2">
          <span className="font-display text-xl font-bold">{formatPaise(product.pricePaise)}</span>
          {product.mrpPaise > product.pricePaise && <s className="text-xs text-muted">{formatPaise(product.mrpPaise)}</s>}
        </p>
      </div>
    </article>
  );
}
