import { ActionForm } from "@/components/action-form";
import { ImageInput } from "@/components/client-ui";
import { Field, Notice, PageTitle, StoredImage } from "@/components/ui";
import { requireAdmin } from "@/modules/auth";
import { getSettings } from "@/modules/settings";
import { updateSettingsAction } from "../../actions";

export default async function SettingsPage() {
  await requireAdmin();
  const settings = await getSettings();

  return (
    <div className="max-w-3xl space-y-8">
      <PageTitle title="Settings" subtitle="Set up your shop, WhatsApp and UPI payments." />
      <ActionForm action={updateSettingsAction} submitLabel="Save settings" className="space-y-6">
        <section className="card space-y-5">
          <h2>Shop details</h2>
          <Field label="Shop name" name="shopName" defaultValue={settings.shopName} maxLength={60} required />
          <Field
            label="WhatsApp number"
            name="whatsappNumber"
            type="tel"
            defaultValue={settings.whatsappNumber && `+${settings.whatsappNumber}`}
            placeholder="98765 43210"
            hint="Customers send payment screenshots here. Leave it blank to hide the WhatsApp button."
          />
        </section>
        <section className="card space-y-5">
          <h2>UPI payments</h2>
          <Field
            label="Name shown in the UPI app"
            name="payeeName"
            defaultValue={settings.payeeName}
            maxLength={80}
            hint="Customers check this name before paying."
          />
          {settings.qrImageId ? (
            <div className="space-y-2">
              <p className="field">Current QR code</p>
              <StoredImage eager id={settings.qrImageId} alt="Current UPI QR code" className="w-56 rounded-2xl border border-line bg-white p-3" />
            </div>
          ) : (
            <Notice tone="orange" icon="qr" title="UPI is off">
              <p>Customers cannot choose UPI until you upload a QR code.</p>
            </Notice>
          )}
          <ImageInput
            label={settings.qrImageId ? "Replace the UPI QR code" : "UPI QR code"}
            name="qr"
            hint="After saving, scan it with your phone to check that it opens your account."
          />
        </section>
      </ActionForm>
    </div>
  );
}
