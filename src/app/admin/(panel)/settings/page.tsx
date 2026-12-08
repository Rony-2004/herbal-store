import { ActionForm } from "@/components/action-form";
import { ImageInput } from "@/components/client-ui";
import { FormSection, PrefixField, TextField } from "@/components/form-parts";
import { Icon } from "@/components/icons";
import { Notice, PageTitle, StoredImage } from "@/components/ui";
import { requireAdmin } from "@/modules/auth";
import { getSettings } from "@/modules/settings";
import { updateSettingsAction } from "../../actions";

export default async function SettingsPage() {
  await requireAdmin();
  // Read fresh, not from the cache, so the form always shows what is saved.
  const settings = await getSettings();

  return (
    <div className="space-y-6">
      <PageTitle title="Settings" subtitle="Your shop's name, WhatsApp number and UPI payments." />
      <ActionForm action={updateSettingsAction} submitLabel="Save settings" className="" saveBar={{ note: "Changes show in the shop as soon as you save." }}>
        <FormSection title="Shop details" description="Shown in the header, the footer and the browser tab.">
          <TextField label="Shop name" name="shopName" defaultValue={settings.shopName} maxLength={60} required />
        </FormSection>

        <FormSection title="WhatsApp" description="After paying by UPI, customers get a button that opens a chat with you, with their order details already typed.">
          <PrefixField
            label="WhatsApp number"
            prefix="+91"
            name="whatsappNumber"
            type="tel"
            defaultValue={settings.whatsappNumber ? settings.whatsappNumber.slice(-10) : ""}
            placeholder="98765 43210"
            hint="Leave it blank to hide the WhatsApp button."
          />
        </FormSection>

        <FormSection title="UPI payments" description="Customers scan your QR code, pay the exact amount, then send you the UTR number and a screenshot.">
          <TextField label="Name shown in the UPI app" name="payeeName" defaultValue={settings.payeeName} maxLength={80} hint="Customers check this name before paying." />
          {settings.qrImageId ? (
            <div className="flex flex-wrap items-center gap-5 rounded-2xl bg-surface p-4 ring-1 ring-line">
              <StoredImage eager id={settings.qrImageId} alt="Current UPI QR code" className="size-36 rounded-2xl bg-white object-contain p-2 shadow-soft" />
              <div className="space-y-1">
                <p className="flex items-center gap-2 font-bold text-brand-dark"><Icon name="check" className="size-5 text-brand" /> UPI is on</p>
                <p className="max-w-xs text-sm text-muted">This QR code is shown at checkout. Upload a new one below to replace it.</p>
              </div>
            </div>
          ) : (
            <Notice tone="orange" icon="qr" title="UPI is off">
              <p>Customers cannot choose UPI until you upload a QR code.</p>
            </Notice>
          )}
          <ImageInput
            label={settings.qrImageId ? "Replace the QR code" : "UPI QR code"}
            name="qr"
            hint="After saving, scan it with your phone to check it opens your account"
          />
        </FormSection>
      </ActionForm>
    </div>
  );
}
