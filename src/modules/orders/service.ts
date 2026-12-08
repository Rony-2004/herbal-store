import { and, asc, count, desc, eq, inArray, notInArray, type SQL } from "drizzle-orm";
import { z } from "zod";
import { takeCart } from "@/modules/cart";
import { getProductsByIds, reserveStock, restoreStock } from "@/modules/catalog";
import { prepareImage } from "@/modules/media";
import { createPayment, getPayment, parseUtr, recordSubmission, setPaymentStatus } from "@/modules/payments";
import { getSettings } from "@/modules/settings";
import { getDb, type Executor } from "@/shared/db";
import { AppError } from "@/shared/errors";
import { allowedSteps, paymentStatusAfterReject, type AdminStep, type OrderStatus } from "./rules";
import { orderItems, orders } from "./schema";

export type Order = typeof orders.$inferSelect;

const ADMIN_PAGE_SIZE = 30;

const checkoutInput = z.object({
  shipName: z.string().trim().min(2, "Enter the receiver's name.").max(80, "Name is too long."),
  shipPhone: z
    .string()
    .transform((value) => value.replace(/[\s()+-]/g, ""))
    .pipe(z.string().regex(/^(?:91|0)?[6-9]\d{9}$/, "Enter a valid 10-digit mobile number."))
    .transform((digits) => `+91${digits.slice(-10)}`),
  shipAddress: z.string().trim().min(8, "Enter the full address.").max(400, "Address is too long."),
  shipCity: z.string().trim().min(2, "Enter the city.").max(80, "City is too long."),
  shipState: z.string().trim().min(2, "Select the state.").max(60, "State is too long."),
  shipPincode: z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a valid 6-digit PIN code."),
  paymentMethod: z.enum(["cod", "upi"], "Choose a payment method."),
  expectedTotalPaise: z.coerce.number().int(),
});

export async function placeOrder(userId: string, input: unknown): Promise<string> {
  const { expectedTotalPaise, ...details } = checkoutInput.parse(input);
  if (details.paymentMethod === "upi" && !(await getSettings()).qrImageId) {
    throw new AppError("UPI payment is not available right now. Please choose cash on delivery.");
  }

  // Everything below succeeds or fails together. On any error, the cart and
  // the stock go back to how they were.
  return getDb().transaction(async (tx) => {
    const cart = await takeCart(tx, userId);
    if (cart.length === 0) throw new AppError("Your cart is empty. If you just ordered, check My orders.");

    const items = await reserveStock(tx, cart);
    const totalPaise = items.reduce((sum, item) => sum + item.unitPaise * item.quantity, 0);
    if (totalPaise !== expectedTotalPaise) {
      throw new AppError("A price or your cart has changed. Reload this page to see the new total.");
    }

    const [order] = await tx.insert(orders).values({ ...details, userId, totalPaise }).returning({ id: orders.id });
    if (!order) throw new Error("Order insert returned no row");
    await tx.insert(orderItems).values(items.map((item) => ({ ...item, orderId: order.id })));
    await createPayment(tx, order.id);
    return order.id;
  });
}

export async function submitUpiPayment(
  userId: string,
  orderId: string,
  input: { utr: unknown; screenshot: File | undefined },
): Promise<void> {
  const utr = parseUtr(input.utr);
  if (!input.screenshot) throw new AppError("Attach your payment screenshot.");

  const awaitingPayment = and(
    eq(orders.id, orderId),
    eq(orders.userId, userId),
    eq(orders.paymentMethod, "upi"),
    eq(orders.status, "placed"),
  );
  const notPayable = "This order is not waiting for payment. Reload the page to see its status.";

  // Check ownership before spending time on image processing.
  const [payable] = await getDb().select({ id: orders.id }).from(orders).where(awaitingPayment);
  if (!payable) throw new AppError(notPayable);
  const screenshot = await prepareImage(input.screenshot, "payment_screenshot");

  await getDb().transaction(async (tx) => {
    // Checked again here, because the order may have changed in the meantime.
    const [order] = await tx
      .update(orders)
      .set({ status: "payment_submitted", updatedAt: new Date() })
      .where(awaitingPayment)
      .returning({ id: orders.id });
    if (!order) throw new AppError(notPayable);
    await recordSubmission(tx, order.id, { utr, screenshot, customerId: userId });
  });
}

/** Locks the order so two admin clicks cannot both change it. */
async function changeOrder(orderId: string, step: AdminStep, apply: (tx: Executor, order: Order) => Promise<void>) {
  await getDb().transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    if (!order) throw new AppError("Order not found.");
    if (!allowedSteps(order).includes(step)) {
      throw new AppError("This order has changed. Reload the page to see its status.");
    }
    await apply(tx, order);
  });
}

async function setStatus(tx: Executor, orderId: string, status: OrderStatus, rejectReason?: string) {
  await tx.update(orders).set({ status, rejectReason, updatedAt: new Date() }).where(eq(orders.id, orderId));
}

export function acceptOrder(orderId: string): Promise<void> {
  return changeOrder(orderId, "accept", async (tx, order) => {
    await setStatus(tx, order.id, "accepted");
    if (order.paymentMethod === "upi") await setPaymentStatus(tx, order.id, "paid");
  });
}

export function shipOrder(orderId: string): Promise<void> {
  return changeOrder(orderId, "ship", (tx, order) => setStatus(tx, order.id, "shipped"));
}

export function deliverOrder(orderId: string): Promise<void> {
  return changeOrder(orderId, "deliver", async (tx, order) => {
    await setStatus(tx, order.id, "delivered");
    if (order.paymentMethod === "cod") await setPaymentStatus(tx, order.id, "paid");
  });
}

const rejectInput = z.object({
  reason: z.string().trim().min(3, "Enter a reason. The customer will see it.").max(300, "Reason is too long."),
  moneyReceived: z.literal("on").optional(),
});

export async function rejectOrder(orderId: string, input: unknown): Promise<void> {
  const { reason, moneyReceived } = rejectInput.parse(input);
  await changeOrder(orderId, "reject", async (tx, order) => {
    const lines = await tx
      .select({ productId: orderItems.productId, quantity: orderItems.quantity })
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));
    await restoreStock(tx, lines);
    await setStatus(tx, order.id, "rejected", reason);
    await setPaymentStatus(tx, order.id, paymentStatusAfterReject(order, moneyReceived === "on"));
  });
}

export async function markRefunded(orderId: string): Promise<void> {
  const payment = await getPayment(orderId);
  if (payment?.status !== "refund_due") throw new AppError("This order has no refund due.");
  await setPaymentStatus(getDb(), orderId, "refunded");
}

async function findOrder(where: SQL | undefined) {
  const [order] = await getDb().select().from(orders).where(where);
  if (!order) return null;
  const [items, payment] = await Promise.all([
    getDb().select().from(orderItems).where(eq(orderItems.orderId, order.id)).orderBy(asc(orderItems.name)),
    getPayment(order.id),
  ]);
  if (!payment) throw new Error(`Order ${order.orderNo} has no payment record`);
  return { order, items, payment };
}

/** The user id is part of the query, so customers can only load their own orders. */
export const getCustomerOrder = (userId: string, orderId: string) =>
  findOrder(and(eq(orders.id, orderId), eq(orders.userId, userId)));

export const getOrderForAdmin = (orderId: string) => findOrder(eq(orders.id, orderId));

/** Orders that are finished. Everything else is still active. */
export const PAST_STATUSES: OrderStatus[] = ["delivered", "rejected"];
export type OrdersTab = "active" | "past";

/** A customer's orders, newest first, each with up to four product pictures. */
export async function listCustomerOrders(userId: string, tab: OrdersTab) {
  const finished = tab === "past" ? inArray(orders.status, PAST_STATUSES) : notInArray(orders.status, PAST_STATUSES);
  const list = await getDb()
    .select()
    .from(orders)
    .where(and(eq(orders.userId, userId), finished))
    .orderBy(desc(orders.createdAt))
    .limit(100);
  if (list.length === 0) return [];

  const items = await getDb()
    .select({ orderId: orderItems.orderId, productId: orderItems.productId, name: orderItems.name, quantity: orderItems.quantity })
    .from(orderItems)
    .where(inArray(orderItems.orderId, list.map((order) => order.id)));
  const covers = new Map(
    (await getProductsByIds([...new Set(items.map((item) => item.productId))])).map((product) => [product.id, product.imageId]),
  );
  return list.map((order) => {
    const lines = items.filter((item) => item.orderId === order.id);
    return {
      ...order,
      itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
      names: lines.map((line) => line.name),
      imageIds: lines.slice(0, 4).map((line) => covers.get(line.productId) ?? null),
    };
  });
}

export async function countActiveOrders(userId: string): Promise<number> {
  const [row] = await getDb()
    .select({ total: count() })
    .from(orders)
    .where(and(eq(orders.userId, userId), notInArray(orders.status, PAST_STATUSES)));
  return row?.total ?? 0;
}

/** The items of one of the customer's orders, for Buy again. */
export async function getOrderLinesForReorder(userId: string, orderId: string) {
  return getDb()
    .select({ productId: orderItems.productId, quantity: orderItems.quantity })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(and(eq(orders.id, orderId), eq(orders.userId, userId)));
}

export async function listOrdersForAdmin(filter: { status?: OrderStatus; page: number }) {
  const rows = await getDb()
    .select()
    .from(orders)
    .where(filter.status ? eq(orders.status, filter.status) : undefined)
    .orderBy(desc(orders.createdAt))
    .limit(ADMIN_PAGE_SIZE + 1)
    .offset((filter.page - 1) * ADMIN_PAGE_SIZE);
  return { items: rows.slice(0, ADMIN_PAGE_SIZE), hasMore: rows.length > ADMIN_PAGE_SIZE };
}

export async function countOrdersByStatus(): Promise<Partial<Record<OrderStatus, number>>> {
  const rows = await getDb().select({ status: orders.status, total: count() }).from(orders).groupBy(orders.status);
  return Object.fromEntries(rows.map((row) => [row.status, row.total]));
}
