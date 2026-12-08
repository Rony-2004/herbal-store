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
    <div className="space-y-4">
      <PageTitle title="Edit product" subtitle={product.name} back={{ href: "/admin/products", label: "All products" }} />
      <ProductForm action={updateProductAction.bind(null, product.id)} product={product} />
      <section className="grid gap-5 rounded-3xl bg-danger-soft/60 p-5 ring-1 ring-danger/20 sm:p-6 lg:grid-cols-[17rem_1fr] lg:gap-10">
        <div>
          <h2 className="text-xl text-danger">Delete product</h2>
          <p className="mt-1.5 text-sm text-muted">It is removed from the shop and this list. Past orders keep their details.</p>
        </div>
        <ActionForm
          action={deleteProductAction.bind(null, product.id)}
          submitLabel="Delete product"
          buttonClassName="btn btn-danger w-fit self-center"
          confirmMessage={`Delete ${product.name}?`}
        />
      </section>
    </div>
  );
}
