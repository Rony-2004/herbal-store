import type { PaymentStatus } from "@/modules/payments";
import type { orders } from "./schema";

export type OrderStatus = (typeof orders.status.enumValues)[number];
export type PaymentMethod = (typeof orders.paymentMethod.enumValues)[number];
export type AdminStep = "accept" | "ship" | "deliver" | "reject";

type OrderState = { status: OrderStatus; paymentMethod: PaymentMethod };

export const ORDER_STATUSES: readonly OrderStatus[] = [
  "placed",
  "payment_submitted",
  "accepted",
  "shipped",
  "delivered",
  "rejected",
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  placed: "Order placed",
  payment_submitted: "Payment submitted",
  accepted: "Accepted",
  shipped: "Shipped",
  delivered: "Delivered",
  rejected: "Rejected",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cod: "Cash on delivery",
  upi: "UPI QR",
};

/** The one place that decides which steps the admin can take on an order. */
export function allowedSteps({ status, paymentMethod }: OrderState): AdminStep[] {
  switch (status) {
    case "placed":
      // A UPI order can only be accepted after the customer submits payment proof.
      return paymentMethod === "cod" ? ["accept", "reject"] : ["reject"];
    case "payment_submitted":
      return ["accept", "reject"];
    case "accepted":
      return ["ship", "reject"];
    case "shipped":
      return ["deliver"];
    case "delivered":
    case "rejected":
      return [];
  }
}

/** Rejecting an order must never lose track of money the shop has received. */
export function paymentStatusAfterReject(order: OrderState, moneyReceived: boolean): PaymentStatus {
  if (order.paymentMethod === "cod") return "cancelled";
  // Accepting a UPI order means the admin already confirmed the money.
  if (order.status === "accepted" || moneyReceived) return "refund_due";
  return order.status === "payment_submitted" ? "not_received" : "cancelled";
}
