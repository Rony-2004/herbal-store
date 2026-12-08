import { ActionForm } from "@/components/action-form";
import { ImageInput } from "@/components/client-ui";
import { Field, StoredImage, TextArea } from "@/components/ui";
import { MAX_PRODUCT_IMAGES, type Product } from "@/modules/catalog";
import type { FormAction } from "@/shared/action";

type Props = { action: FormAction; product?: Product & { imageIds: string[] } };

const rupees = (paise: number | undefined) => (paise === undefined ? undefined : (paise / 100).toFixed(2));

export function ProductForm({ action, product }: Props) {
  return (
    <ActionForm
      action={action}
      submitLabel={product ? "Save changes" : "Add product"}
      className="space-y-6"
      buttonClassName="btn w-full sm:w-auto"
    >
      <section className="card space-y-5">
        <h2>Basic details</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Name" name="name" defaultValue={product?.name} maxLength={120} required />
          <Field label="Category" name="category" defaultValue={product?.category} maxLength={60} placeholder="For example: Teas" hint="Use the same spelling for products that belong together." required />
        </div>
        <TextArea label="Description" name="description" defaultValue={product?.description} maxLength={4000} required />
        <label className="choice">
          <input type="checkbox" name="isVisible" defaultChecked={product?.isVisible ?? true} />
          <span>
            <span className="block font-bold">Show in the shop</span>
            <span className="text-sm text-muted">Turn this off to hide the product from customers.</span>
          </span>
        </label>
      </section>

      <section className="card space-y-5">
        <h2>Pictures</h2>
        {product && (
          <fieldset>
            <legend className="field mb-2">Current pictures</legend>
            <div className="flex flex-wrap gap-4">
              {product.imageIds.map((imageId, index) => (
                <label key={imageId} className="space-y-2 text-sm">
                  <StoredImage id={imageId} alt={`Picture ${index + 1}`} className="size-32 rounded-xl border border-line object-cover" />
                  <span className="flex items-center gap-2">
                    <input type="checkbox" name="removeImageIds" value={imageId} /> Remove
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <ImageInput
          label={product ? "Add pictures" : "Choose pictures"}
          name="images"
          multiple
          required={!product}
          hint={`Up to ${MAX_PRODUCT_IMAGES} in total. JPG, PNG or WebP, up to 5 MB each. The first one is the cover. Square pictures look best.`}
        />
      </section>

      <section className="card space-y-5">
        <h2>Price and stock</h2>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="MRP (₹)" name="mrpPaise" inputMode="decimal" defaultValue={rupees(product?.mrpPaise)} placeholder="250" required />
          <Field label="Selling price (₹)" name="pricePaise" inputMode="decimal" defaultValue={rupees(product?.pricePaise)} placeholder="199.50" hint="Cannot be more than the MRP." required />
          <Field label="Stock" name="stock" type="number" min={0} max={999999} defaultValue={product?.stock} required />
        </div>
        {product && <input type="hidden" name="originalStock" value={product.stock} />}
      </section>

      <section className="card space-y-5">
        <h2>Herbal information</h2>
        <TextArea label="Ingredients" name="ingredients" defaultValue={product?.ingredients} maxLength={4000} required />
        <TextArea label="How to use" name="howToUse" defaultValue={product?.howToUse} maxLength={4000} required />
        <TextArea label="Warnings" name="warnings" defaultValue={product?.warnings} maxLength={4000} required />
      </section>

      <section className="card space-y-5">
        <h2>Batch and manufacturer</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Batch number" name="batchNo" defaultValue={product?.batchNo} maxLength={60} required />
          <Field label="Expiry date" name="expiryDate" type="date" defaultValue={product?.expiryDate} hint="Sales stop automatically on this date." required />
          <Field label="Manufacturer" name="manufacturer" defaultValue={product?.manufacturer} maxLength={160} required />
          <Field label="Manufacturing licence number (optional)" name="licenceNo" defaultValue={product?.licenceNo} maxLength={80} />
        </div>
      </section>
    </ActionForm>
  );
}
