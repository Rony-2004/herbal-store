import Link from "next/link";
import { CartStepper } from "@/components/client-ui";
import { Icon } from "@/components/icons";
import { EmptyState, Notice, PageTitle, StoredImage } from "@/components/ui";
import { requireCustomer } from "@/modules/auth";
import { MAX_QUANTITY, getCart } from "@/modules/cart";
import { formatPaise } from "@/shared/format";
import { single, type SearchParams } from "@/shared/request";
import { setQuantityAction } from "../actions";

export default async function CartPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireCustomer("/cart");
  const [cart, params] = await Promise.all([getCart(user.id), searchParams]);
  const savings = cart.lines.reduce((sum, { product, quantity }) => sum + (product.mrpPaise - product.pricePaise) * quantity, 0);

  if (cart.lines.length === 0) {
    return (
      <EmptyState icon="cart" title="Your cart is empty">
        <p className="text-muted">Products you add will appear here.</p>
        <Link className="btn" href="/">Start shopping</Link>
      </EmptyState>
    );
  }

  return (
    <div className="space-y-6">
      <PageTitle title="My cart" subtitle={`${cart.lines.length} ${cart.lines.length === 1 ? "product" : "products"}`} />
      {single(params.skipped) && (
        <Notice tone="orange" icon="alert">
          <p>Some products from that order are not available now, so they were not added.</p>
        </Notice>
      )}
      <div className="grid gap-5 lg:grid-cols-[1fr_22rem]">
        <ul className="card divide-y divide-line py-1 sm:py-1">
          {cart.lines.map(({ product, quantity, isAvailable }) => (
            <li key={product.id} className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 py-4 sm:grid-cols-[auto_1fr_auto]">
              <StoredImage id={product.imageId} alt="" className="size-20 shrink-0 rounded-xl border border-line object-cover" />
              <div className="min-w-0 flex-1 space-y-2">
                {product.isOnSale ? (
                  <Link href={`/products/${product.id}`} className="line-clamp-2 font-bold wrap-anywhere hover:text-brand">{product.name}</Link>
                ) : (
                  <p className="line-clamp-2 font-bold wrap-anywhere">{product.name}</p>
                )}
                <p className="text-sm">
                  <span className="font-extrabold">{formatPaise(product.pricePaise * quantity)}</span>
                  {product.mrpPaise > product.pricePaise && (
                    <s className="ml-2 text-xs text-muted">{formatPaise(product.mrpPaise * quantity)}</s>
                  )}
                </p>
                {!isAvailable && (
                  <p className="text-sm font-bold text-danger">
                    {product.isOnSale && product.stock > 0 ? `Only ${product.stock} left. Please lower the quantity.` : "Not available. Please remove it."}
                  </p>
                )}
              </div>
              <div className="col-start-2 sm:col-start-auto sm:self-center">
                <CartStepper
                  action={setQuantityAction}
                  productId={product.id}
                  quantity={quantity}
                  max={product.isOnSale ? Math.min(MAX_QUANTITY, Math.max(product.stock, quantity)) : quantity}
                  name={product.name}
                />
              </div>
            </li>
          ))}
        </ul>

        <aside className="h-fit space-y-4 lg:sticky lg:top-24">
          <section className="card space-y-3">
            <h2>Bill details</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Items total (MRP)</dt><dd>{formatPaise(cart.totalPaise + savings)}</dd></div>
              {savings > 0 && <div className="flex justify-between font-bold text-brand"><dt>Discount</dt><dd>−{formatPaise(savings)}</dd></div>}
              <div className="flex justify-between border-t border-line pt-3 text-base font-extrabold"><dt>To pay</dt><dd>{formatPaise(cart.totalPaise)}</dd></div>
            </dl>
          </section>
          {savings > 0 && (
            <p className="rounded-xl bg-brand-soft px-4 py-3 text-center text-sm font-bold text-brand-dark">You save {formatPaise(savings)} on this order</p>
          )}
          {cart.canCheckout ? (
            <Link className="btn w-full" href="/checkout">Proceed to checkout <Icon name="arrow" /></Link>
          ) : (
            <p className="text-center text-sm font-bold text-danger">Fix the products marked in red to continue.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
