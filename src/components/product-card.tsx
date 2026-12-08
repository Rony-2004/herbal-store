import Link from "next/link";
import { addToCartAction } from "@/app/(shop)/actions";
import { AddButton } from "./client-ui";
import { Badge, Price, StoredImage, discountPercent } from "./ui";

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

/** How the ADD button behaves depends on who is looking. */
export type Shopper = "customer" | "guest" | "admin";

export function ProductCard({ product, shopper }: { product: CardProduct; shopper: Shopper }) {
  const discount = discountPercent(product);
  const href = `/products/${product.id}`;
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-soft transition hover:shadow-lift">
      <Link href={href} className="relative block bg-white p-2">
        <StoredImage
          id={product.imageId}
          alt=""
          className={`aspect-square w-full rounded-xl object-cover transition duration-300 group-hover:scale-[1.03] ${product.stock === 0 ? "opacity-40 grayscale" : ""}`}
        />
        {discount > 0 && product.stock > 0 && (
          <span className="absolute top-2 left-2 rounded-tl-xl rounded-br-xl bg-brand px-2.5 py-1 text-xs font-extrabold text-white">
            {discount}% OFF
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-1.5 px-3 pb-3">
        <p className="text-xs font-semibold text-muted wrap-anywhere">{product.category}</p>
        <h3 className="line-clamp-2 min-h-10 text-sm leading-5 font-bold wrap-anywhere">
          <Link href={href} className="after:absolute after:inset-0">{product.name}</Link>
        </h3>
        {product.stock > 0 && product.stock <= LOW_STOCK && <Badge tone="orange">Only {product.stock} left</Badge>}
        <div className="mt-auto flex flex-col gap-2 pt-2">
          <Price {...product} />
          {/* Sits above the card-wide link so it stays clickable. */}
          <div className="relative z-10">
            {product.stock === 0 ? (
              <p className="flex min-h-10 items-center justify-center rounded-xl bg-surface text-sm font-bold text-muted">Out of stock</p>
            ) : shopper === "customer" ? (
              <AddButton action={addToCartAction} productId={product.id} name={product.name} />
            ) : shopper === "guest" ? (
              <Link
                href={`/login?${new URLSearchParams({ next: href })}`}
                className="flex min-h-10 items-center justify-center rounded-xl border-2 border-brand bg-brand-soft text-sm font-extrabold text-brand hover:bg-brand hover:text-white"
              >
                ADD
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}
