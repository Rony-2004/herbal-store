import Link from "next/link";
import { ProductForm } from "@/components/product-form";
import { PageTitle } from "@/components/ui";
import { requireAdmin } from "@/modules/auth";
import { createProductAction } from "../../../actions";

export default async function NewProductPage() {
  await requireAdmin();
  return (
    <div className="max-w-4xl space-y-6">
      <Link className="link text-sm" href="/admin/products">All products</Link>
      <PageTitle title="Add product" subtitle="Copy the details exactly from the product label." />
      <ProductForm action={createProductAction} />
    </div>
  );
}
