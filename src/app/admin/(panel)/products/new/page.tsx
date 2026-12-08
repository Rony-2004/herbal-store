import { ProductForm } from "@/components/product-form";
import { PageTitle } from "@/components/ui";
import { requireAdmin } from "@/modules/auth";
import { createProductAction } from "../../../actions";

export default async function NewProductPage() {
  await requireAdmin();
  return (
    <div className="space-y-4">
      <PageTitle title="Add product" subtitle="Copy the details exactly from the product label." back={{ href: "/admin/products", label: "All products" }} />
      <ProductForm action={createProductAction} />
    </div>
  );
}
