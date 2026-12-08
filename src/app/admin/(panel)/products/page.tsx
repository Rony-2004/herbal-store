import Link from "next/link";
import { Icon } from "@/components/icons";
import { Badge, EmptyState, PageTitle, StoredImage } from "@/components/ui";
import { requireAdmin } from "@/modules/auth";
import { listProductsForAdmin } from "@/modules/catalog";
import { formatDay, formatPaise, todayInIndia } from "@/shared/format";

const LOW_STOCK = 5;
const EXPIRY_WARNING_DAYS = 60;

export default async function AdminProductsPage() {
  await requireAdmin();
  const products = await listProductsForAdmin();
  const today = todayInIndia();
  const warnFrom = todayInIndia(new Date(Date.now() + EXPIRY_WARNING_DAYS * 24 * 60 * 60 * 1000));

  return (
    <div className="space-y-8">
      <PageTitle title="Products" subtitle="Manage prices, stock and product details.">
        <Link className="btn" href="/admin/products/new"><Icon name="plus" /> Add product</Link>
      </PageTitle>
      {products.length === 0 ? (
        <EmptyState icon="leaf" title="No products yet">
          <p className="text-muted">Add your first product to start selling.</p>
        </EmptyState>
      ) : (
        <div className="overflow-hidden rounded-3xl bg-white shadow-soft ring-1 ring-line">
          <div aria-hidden="true" className="hidden grid-cols-[auto_1.6fr_auto_1fr] gap-4 border-b border-line bg-surface/70 px-5 py-3 text-xs font-bold tracking-wide text-muted uppercase md:grid">
            <span className="w-16" /><span>Product</span><span>Price and stock</span><span className="text-right">Status</span>
          </div>
        <ul className="divide-y divide-line">
          {products.map((product) => {
            const isExpired = product.expiryDate <= today;
            return (
              <li key={product.id}>
                <Link href={`/admin/products/${product.id}`} className="grid grid-cols-[auto_1fr] items-center gap-4 p-5 transition-colors hover:bg-surface md:grid-cols-[auto_1.6fr_auto_1fr]">
                  <StoredImage id={product.imageId} alt="" className="size-16 rounded-2xl object-cover ring-1 ring-line" />
                  <span className="min-w-0 wrap-anywhere">
                    <span className="block font-bold">{product.name}</span>
                    <span className="text-sm text-muted">{product.category} · Expires {formatDay(product.expiryDate)}</span>
                  </span>
                  <span className="col-start-2 md:col-start-auto">
                    <span className="block font-display text-lg font-bold">{formatPaise(product.pricePaise)}</span>
                    <span className="text-sm text-muted">{product.stock} in stock</span>
                  </span>
                  <span className="col-start-2 flex flex-wrap gap-2 md:col-start-auto md:justify-end">
                    {isExpired && <Badge tone="red">Expired, not for sale</Badge>}
                    {!isExpired && product.expiryDate <= warnFrom && <Badge tone="orange">Expires soon</Badge>}
                    {product.stock === 0 && <Badge tone="red">Out of stock</Badge>}
                    {product.stock > 0 && product.stock <= LOW_STOCK && <Badge tone="orange">Low stock</Badge>}
                    {!product.isVisible && <Badge tone="dark">Hidden</Badge>}
                    {!isExpired && product.isVisible && product.stock > 0 && <Badge>For sale</Badge>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        </div>
      )}
    </div>
  );
}
