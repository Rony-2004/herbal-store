import { pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { images } from "../media/schema";
import { orders } from "../orders/schema";

export const paymentStatus = pgEnum("payment_status", [
  "pending",
  "submitted",
  "paid",
  "not_received",
  "refund_due",
  "refunded",
  "cancelled",
]);

export const payments = pgTable("payments", {
  orderId: uuid("order_id").primaryKey().references(() => orders.id, { onDelete: "cascade" }),
  status: paymentStatus().notNull().default("pending"),
  // Unique so one real payment cannot be claimed for two orders.
  utr: text().unique(),
  screenshotId: uuid("screenshot_id").references(() => images.id),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
