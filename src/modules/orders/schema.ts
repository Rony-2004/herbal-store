import { index, integer, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { users } from "../auth/schema";
import { products } from "../catalog/schema";

export const orderStatus = pgEnum("order_status", [
  "placed",
  "payment_submitted",
  "accepted",
  "shipped",
  "delivered",
  "rejected",
]);
export const paymentMethod = pgEnum("payment_method", ["cod", "upi"]);

export const orders = pgTable(
  "orders",
  {
    id: uuid().primaryKey().defaultRandom(),
    orderNo: integer("order_no").notNull().unique().generatedAlwaysAsIdentity({ startWith: 1001 }),
    userId: uuid("user_id").notNull().references(() => users.id),
    status: orderStatus().notNull().default("placed"),
    paymentMethod: paymentMethod("payment_method").notNull(),
    totalPaise: integer("total_paise").notNull(),
    shipName: text("ship_name").notNull(),
    shipPhone: text("ship_phone").notNull(),
    shipAddress: text("ship_address").notNull(),
    shipCity: text("ship_city").notNull(),
    shipState: text("ship_state").notNull(),
    shipPincode: text("ship_pincode").notNull(),
    rejectReason: text("reject_reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("orders_user").on(t.userId, t.createdAt),
    index("orders_status").on(t.status, t.createdAt),
  ],
);

// Name, price and batch are copied so later product edits never change an old order.
export const orderItems = pgTable(
  "order_items",
  {
    id: uuid().primaryKey().defaultRandom(),
    orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    productId: uuid("product_id").notNull().references(() => products.id),
    name: text().notNull(),
    batchNo: text("batch_no").notNull(),
    unitPaise: integer("unit_paise").notNull(),
    quantity: integer().notNull(),
  },
  (t) => [index("order_items_order").on(t.orderId)],
);
