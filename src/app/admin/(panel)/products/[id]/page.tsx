import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { ProductForm } from "@/components/product-form";
import { PageTitle } from "@/components/ui";
import { requireAdmin } from "@/modules/auth";
import { getProductForAdmin } from "@/modules/catalog";
import { isUuid } from "@/shared/format";
import { deleteProductAction, updateProductAction } from "../../../actions";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const product = isUuid(id) ? await getProductForAdmin(id) : null;
  if (!product) notFound();

  return (
    <div className="max-w-4xl space-y-6">
      <Link className="link text-sm" href="/admin/products">All products</Link>
      <PageTitle title="Edit product" subtitle={product.name} />
      <ProductForm action={updateProductAction.bind(null, product.id)} product={product} />
      <section className="card space-y-4 border-danger/40">
        <h2>Delete product</h2>
        <p className="text-sm">It will be removed from the shop and this list. Past orders are kept.</p>
        <ActionForm
          action={deleteProductAction.bind(null, product.id)}
          submitLabel="Delete product"
          buttonClassName="btn btn-danger"
          confirmMessage={`Delete ${product.name}?`}
        />
      </section>
    </div>
  );
}
