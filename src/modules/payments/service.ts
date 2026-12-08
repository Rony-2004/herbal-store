import { eq } from "drizzle-orm";
import { z } from "zod";
import { saveImage, type PreparedImage } from "@/modules/media";
import { getDb, type Executor } from "@/shared/db";
import { AppError, isUniqueViolation } from "@/shared/errors";
import { formatPaise } from "@/shared/format";
import { payments } from "./schema";

export type PaymentStatus = (typeof payments.status.enumValues)[number];

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: "Not paid yet",
  submitted: "Waiting for payment check",
  paid: "Paid",
  not_received: "Payment not received",
  refund_due: "Refund due",
  refunded: "Refunded",
  cancelled: "No payment needed",
};

const utrInput = z
  .string()
  .transform((value) => value.replace(/\s/g, ""))
  .pipe(z.string().regex(/^\d{12}$/, "Enter the 12-digit UTR number from your UPI app."));

export const parseUtr = (value: unknown): string => utrInput.parse(value);

export async function createPayment(tx: Executor, orderId: string): Promise<void> {
  await tx.insert(payments).values({ orderId });
}

export async function getPayment(orderId: string) {
  const [payment] = await getDb().select().from(payments).where(eq(payments.orderId, orderId));
  return payment ?? null;
}

export async function recordSubmission(
  tx: Executor,
  orderId: string,
  proof: { utr: string; screenshot: PreparedImage; customerId: string },
): Promise<void> {
  const screenshotId = await saveImage(tx, proof.screenshot, "payment_screenshot", proof.customerId);
  try {
    await tx
      .update(payments)
      .set({ status: "submitted", utr: proof.utr, screenshotId, submittedAt: new Date(), updatedAt: new Date() })
      .where(eq(payments.orderId, orderId));
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError("This UTR number was already used for another order. Please check it.");
    }
    throw error;
  }
}

export async function setPaymentStatus(tx: Executor, orderId: string, status: PaymentStatus): Promise<void> {
  await tx.update(payments).set({ status, updatedAt: new Date() }).where(eq(payments.orderId, orderId));
}

/**
 * Opens the shop's chat with a message already typed. WhatsApp links cannot
 * attach files, so the message reminds the customer to add the screenshot.
 */
export function whatsappLink(
  number: string,
  order: { orderNo: number; totalPaise: number; utr: string },
): string | null {
  if (!number) return null;
  const message = [
    `Hello, I have paid for order #${order.orderNo}.`,
    `Amount: ${formatPaise(order.totalPaise)}`,
    `UTR: ${order.utr}`,
    "I am attaching my payment screenshot.",
  ].join("\n");
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
