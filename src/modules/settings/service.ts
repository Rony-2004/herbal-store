import { z } from "zod";
import { deleteImages, prepareImage, saveImage } from "@/modules/media";
import { getDb } from "@/shared/db";
import { settings } from "./schema";

export type Settings = Omit<typeof settings.$inferSelect, "id">;

const DEFAULTS: Settings = { shopName: "Herbal Store", whatsappNumber: "", payeeName: "", qrImageId: null };

const settingsInput = z.object({
  shopName: z.string().trim().min(2, "Enter the shop name.").max(60, "Shop name is too long."),
  payeeName: z.string().trim().max(80, "Payee name is too long."),
  // Saved as 91XXXXXXXXXX, the format wa.me links need. Blank turns WhatsApp off.
  whatsappNumber: z
    .string()
    .transform((value) => value.replace(/[\s()+-]/g, ""))
    .pipe(z.string().regex(/^(?:(?:91|0)?[6-9]\d{9})?$/, "Enter a valid 10-digit Indian WhatsApp number."))
    .transform((digits) => (digits ? `91${digits.slice(-10)}` : "")),
});

export async function getSettings(): Promise<Settings> {
  const [row] = await getDb().select().from(settings);
  return row ?? DEFAULTS;
}

export async function updateSettings(input: unknown, qrFile: File | undefined, adminId: string): Promise<void> {
  const data = settingsInput.parse(input);
  const prepared = qrFile ? await prepareImage(qrFile, "payment_qr") : null;

  await getDb().transaction(async (tx) => {
    const [current] = await tx.select({ qrImageId: settings.qrImageId }).from(settings).for("update");
    const qr = prepared ? { qrImageId: await saveImage(tx, prepared, "payment_qr", adminId) } : {};
    await tx
      .insert(settings)
      .values({ id: 1, ...data, ...qr })
      .onConflictDoUpdate({ target: settings.id, set: { ...data, ...qr } });
    if (prepared && current?.qrImageId) await deleteImages(tx, "payment_qr", [current.qrImageId]);
  });
}
