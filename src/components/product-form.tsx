import { ActionForm } from "@/components/action-form";
import { ImageInput } from "@/components/client-ui";
import { FormSection, PrefixField, Switch, TextAreaField, TextField } from "@/components/form-parts";
import { StoredImage } from "@/components/ui";
import { MAX_PRODUCT_IMAGES, type Product } from "@/modules/catalog";
import type { FormAction } from "@/shared/action";

type Props = { action: FormAction; product?: Product & { imageIds: string[] } };

const rupees = (paise: number | undefined) => (paise === undefined ? undefined : (paise / 100).toFixed(2));

export function ProductForm({ action, product }: Props) {
  return (
    <ActionForm
      action={action}
      submitLabel={product ? "Save changes" : "Add product"}
      className=""
      saveBar={{ cancelHref: "/admin/products", note: product ? "Changes show in the shop as soon as you save." : "The product appears in the shop as soon as you add it." }}
    >
      <FormSection title="Basic details" description="What customers see first, in the product list and at the top of the product page.">
        <TextField label="Name" name="name" defaultValue={product?.name} maxLength={120} placeholder="For example: Ashwagandha powder 100 g" required />
        <TextField
          label="Category"
          name="category"
          defaultValue={product?.category}
          maxLength={60}
          placeholder="For example: Powders"
          hint="Use the same spelling for products that belong together, so they group into one category."
          required
        />
        <TextAreaField label="Description" name="description" defaultValue={product?.description} maxLength={4000} placeholder="What it is and what it is for." required />
        <Switch name="isVisible" defaultChecked={product?.isVisible ?? true} label="Show in the shop" description="Turn this off to hide the product from customers." />
      </FormSection>

      <FormSection title="Pictures" description={`Up to ${MAX_PRODUCT_IMAGES} pictures. The first one is the cover in the product list. Square pictures look best.`}>
        {product && product.imageIds.length > 0 && (
          <fieldset className="space-y-3">
            <legend className="field">Current pictures. Tap a picture to remove it.</legend>
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {product.imageIds.map((imageId, index) => (
                <li key={imageId}>
                  <label className="group relative block cursor-pointer overflow-hidden rounded-2xl ring-1 ring-line has-checked:ring-2 has-checked:ring-danger">
                    <input type="checkbox" name="removeImageIds" value={imageId} className="peer sr-only" aria-label={`Remove picture ${index + 1}`} />
                    <StoredImage id={imageId} alt={`Picture ${index + 1}`} className="aspect-square w-full object-cover transition peer-checked:opacity-40 peer-checked:grayscale" />
                    {index === 0 && (
                      <span className="absolute top-2 left-2 rounded-full bg-lime px-2 py-0.5 text-[11px] font-extrabold text-brand-dark peer-checked:hidden">Cover</span>
                    )}
                    <span className="absolute inset-x-2 bottom-2 hidden rounded-full bg-danger py-1 text-center text-xs font-bold text-white peer-checked:block">Will be removed</span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
        )}
        <ImageInput
          label={product ? "Add more pictures" : "Pictures"}
          name="images"
          multiple
          required={!product}
          showCover={!product}
          hint="JPG, PNG or WebP, up to 5 MB each"
        />
      </FormSection>

      <FormSection title="Price and stock" description="Customers pay the selling price. The MRP is shown crossed out next to it, with the discount.">
        <div className="grid gap-5 sm:grid-cols-2">
          <PrefixField label="MRP" prefix="₹" name="mrpPaise" inputMode="decimal" defaultValue={rupees(product?.mrpPaise)} placeholder="250.00" required />
          <PrefixField label="Selling price" prefix="₹" name="pricePaise" inputMode="decimal" defaultValue={rupees(product?.pricePaise)} placeholder="199.50" hint="Cannot be more than the MRP." required />
        </div>
        <TextField label="Stock" name="stock" type="number" min={0} max={999999} defaultValue={product?.stock} placeholder="0" hint="How many you have now. Orders take stock automatically, and rejected orders put it back." required />
        {product && <input type="hidden" name="originalStock" value={product.stock} />}
      </FormSection>

      <FormSection title="Herbal information" description="Copy these exactly from the label. Customers read them before they buy.">
        <TextAreaField label="Ingredients" name="ingredients" defaultValue={product?.ingredients} maxLength={4000} required />
        <TextAreaField label="How to use" name="howToUse" defaultValue={product?.howToUse} maxLength={4000} required />
        <TextAreaField label="Warnings" name="warnings" defaultValue={product?.warnings} maxLength={4000} required />
      </FormSection>

      <FormSection title="Batch and manufacturer" description="The product stops selling automatically on its expiry date.">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Batch number" name="batchNo" defaultValue={product?.batchNo} maxLength={60} required />
          <TextField label="Expiry date" name="expiryDate" type="date" defaultValue={product?.expiryDate} required />
          <TextField label="Manufacturer" name="manufacturer" defaultValue={product?.manufacturer} maxLength={160} required />
          <TextField label="Manufacturing licence number" optional name="licenceNo" defaultValue={product?.licenceNo} maxLength={80} />
        </div>
      </FormSection>
    </ActionForm>
  );
}
