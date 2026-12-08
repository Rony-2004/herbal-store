import { redirect } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Icon } from "@/components/icons";
import { Field, PageTitle, StoredImage, TextArea } from "@/components/ui";
import { requireCustomer } from "@/modules/auth";
import { getCart } from "@/modules/cart";
import { getSettingsCached } from "@/modules/settings";
import { formatPaise } from "@/shared/format";
import { INDIAN_STATES } from "@/shared/states";
import { placeOrderAction } from "../actions";

export default async function CheckoutPage() {
  const user = await requireCustomer("/checkout");
  const [cart, settings] = await Promise.all([getCart(user.id), getSettingsCached()]);
  if (!cart.canCheckout) redirect("/cart");
  const upiReady = settings.qrImageId !== null;

  return (
    <div className="space-y-6">
      <PageTitle title="Checkout" subtitle="Add your address and choose how to pay." back={{ href: "/cart", label: "Back to cart" }} />
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <ActionForm
          action={placeOrderAction}
          submitLabel={`Place order for ${formatPaise(cart.totalPaise)}`}
          className="order-last space-y-6 lg:order-none"
          buttonClassName="btn w-full text-lg"
        >
          {/* The server works out the real total. This only detects changes. */}
          <input type="hidden" name="expectedTotalPaise" value={cart.totalPaise} />
          <section className="card space-y-5">
            <h2>Delivery address</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Receiver's name" name="shipName" autoComplete="name" defaultValue={user.name} maxLength={80} required />
              <Field label="Mobile number" name="shipPhone" type="tel" autoComplete="tel" placeholder="+91 98765 43210" required />
            </div>
            <TextArea label="Full address" name="shipAddress" autoComplete="street-address" placeholder="House number, street, area and landmark" maxLength={400} required />
            <div className="grid gap-5 sm:grid-cols-3">
              <Field label="City" name="shipCity" autoComplete="address-level2" maxLength={80} required />
              <label className="field">
                State
                <select className="input" name="shipState" autoComplete="address-level1" defaultValue="" required>
                  <option value="" disabled>Select</option>
                  {INDIAN_STATES.map((state) => <option key={state}>{state}</option>)}
                </select>
              </label>
              <Field label="PIN code" name="shipPincode" inputMode="numeric" autoComplete="postal-code" pattern="[1-9][0-9]{5}" title="6-digit PIN code" required />
            </div>
          </section>
          <fieldset className="card">
            <legend className="sr-only">Payment method</legend>
            <h2 aria-hidden="true" className="mb-5">Payment method</h2>
            <div className="grid gap-3">
              <label className="choice">
                <input type="radio" name="paymentMethod" value="cod" required />
                <span className="icon-tile bg-white"><Icon name="cash" /></span>
                <span>
                  <span className="block font-bold">Cash on delivery</span>
                  <span className="text-sm text-muted">Pay when your order arrives.</span>
                </span>
              </label>
              <label className="choice">
                <input type="radio" name="paymentMethod" value="upi" disabled={!upiReady} required />
                <span className="icon-tile bg-white"><Icon name="qr" /></span>
                <span>
                  <span className="block font-bold">UPI QR</span>
                  <span className="text-sm text-muted">
                    {upiReady ? "Scan the QR code on the next page, then send your payment details." : "Not available right now."}
                  </span>
                </span>
              </label>
            </div>
          </fieldset>
        </ActionForm>

        <aside className="card h-fit space-y-5 lg:sticky lg:top-24">
          <h2>Your order</h2>
          <ul className="space-y-4">
            {cart.lines.map(({ product, quantity }) => (
              <li key={product.id} className="flex items-center gap-3 text-sm">
                <StoredImage id={product.imageId} alt="" className="size-14 shrink-0 rounded-lg object-cover" />
                <span className="min-w-0 flex-1 wrap-anywhere">
                  <span className="block font-semibold">{product.name}</span>
                  <span className="text-muted">Quantity {quantity}</span>
                </span>
                <span className="font-semibold">{formatPaise(product.pricePaise * quantity)}</span>
              </li>
            ))}
          </ul>
          <p className="flex justify-between border-t border-line pt-5 text-xl font-bold">
            <span>Total</span>
            <span>{formatPaise(cart.totalPaise)}</span>
          </p>
        </aside>
      </div>
    </div>
  );
}
