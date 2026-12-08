import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Gallery, QuantityInput } from "@/components/client-ui";
import { Icon } from "@/components/icons";
import { Badge, Notice, PageTitle, Price } from "@/components/ui";
import { getCurrentUser } from "@/modules/auth";
import { MAX_QUANTITY } from "@/modules/cart";
import { getProductCached } from "@/modules/catalog";
import { getSettingsCached } from "@/modules/settings";
import { formatDay, isUuid } from "@/shared/format";
import { addToCartAction } from "../../actions";

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = isUuid(id) ? await getProductCached(id) : null;
  if (!product) notFound();
  const [user, settings] = await Promise.all([getCurrentUser(), getSettingsCached()]);

  const sections = [
    ["About this product", product.description],
    ["Ingredients", product.ingredients],
    ["How to use", product.howToUse],
  ] as const;
  const facts = [
    ["Manufacturer", product.manufacturer],
    ["Licence number", product.licenceNo],
    ["Batch number", product.batchNo],
    ["Expiry date", formatDay(product.expiryDate)],
  ].filter(([, value]) => value);

  return (
    <div className="space-y-6">
      <PageTitle title="" back={{ href: `/?${new URLSearchParams({ category: product.category })}#products`, label: product.category }} />

      <div className="grid gap-6 md:grid-cols-2 lg:gap-12">
        <Gallery imageIds={product.imageIds} name={product.name} />
        <div className="space-y-5">
          <div className="space-y-2">
            <Badge>{product.category}</Badge>
            <h1 className="text-4xl leading-tight text-balance wrap-anywhere sm:text-5xl">{product.name}</h1>
            <p className="text-sm text-muted wrap-anywhere">By {product.manufacturer}</p>
          </div>
          <div className="card space-y-5 rounded-[2rem]">
            <div>
              <Price {...product} large />
              <p className="mt-1 text-xs text-muted">Inclusive of all taxes</p>
            </div>
            {product.stock === 0 ? (
              <p className="rounded-xl bg-surface p-4 text-center font-bold text-muted">Out of stock</p>
            ) : user?.role === "customer" ? (
              <ActionForm action={addToCartAction} submitLabel="Add to cart" className="flex flex-wrap items-center gap-3" buttonClassName="btn flex-1">
                <input type="hidden" name="productId" value={product.id} />
                <QuantityInput max={Math.min(MAX_QUANTITY, product.stock)} />
              </ActionForm>
            ) : user ? (
              <p className="text-sm text-muted">You are logged in as the admin. Use a customer account to place orders.</p>
            ) : (
              <Link className="btn w-full" href={`/login?${new URLSearchParams({ next: `/products/${product.id}` })}`}>
                Log in to buy <Icon name="arrow" />
              </Link>
            )}
            <ul className="grid gap-2 border-t border-line pt-4 text-sm font-semibold">
              <li className="flex items-center gap-3"><Icon name="cash" className="size-5 text-brand" /> Cash on delivery</li>
              {settings.qrImageId && <li className="flex items-center gap-3"><Icon name="qr" className="size-5 text-brand" /> Pay by UPI QR</li>}
              <li className="flex items-center gap-3"><Icon name="shield" className="size-5 text-brand" /> Expires {formatDay(product.expiryDate)}</li>
            </ul>
          </div>
          <Notice tone="orange" icon="alert" title="Warnings">
            <p className="whitespace-pre-line">{product.warnings}</p>
          </Notice>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-[1.6fr_1fr]">
        <div className="card divide-y divide-line py-0 sm:py-0">
          {sections.map(([title, body]) => (
            <section key={title} className="py-5">
              <h2>{title}</h2>
              <p className="mt-2 leading-relaxed whitespace-pre-line text-ink/85 wrap-anywhere">{body}</p>
            </section>
          ))}
        </div>
        <section className="card h-fit">
          <h2>Product details</h2>
          <dl className="mt-2 divide-y divide-line text-sm">
            {facts.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-3">
                <dt className="text-muted">{label}</dt>
                <dd className="text-right font-bold wrap-anywhere">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </div>
  );
}
