import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getProduct, getProductsByIds, type StockLine } from "@/modules/catalog";
import { getDb, type Executor } from "@/shared/db";
import { AppError } from "@/shared/errors";
import { cartItems } from "./schema";

export const MAX_QUANTITY = 20;

const lineInput = z.object({
  productId: z.uuid("That product was not found."),
  quantity: z.coerce
    .number()
    .int("Quantity must be a whole number.")
    .min(1, "Quantity must be at least 1.")
    .max(MAX_QUANTITY, `You can order at most ${MAX_QUANTITY} of one product.`),
});

async function parseAvailableLine(input: unknown) {
  const line = lineInput.parse(input);
  const product = await getProduct(line.productId);
  if (!product) throw new AppError("This product is no longer available.");
  if (product.stock < line.quantity) {
    throw new AppError(product.stock === 0 ? "This product is out of stock." : `Only ${product.stock} left in stock.`);
  }
  return { ...line, limit: Math.min(MAX_QUANTITY, product.stock) };
}

/** Stock is only reserved at checkout. The limit here is just early feedback. */
export async function addToCart(userId: string, input: unknown): Promise<void> {
  const { productId, quantity, limit } = await parseAvailableLine(input);
  await getDb()
    .insert(cartItems)
    .values({ userId, productId, quantity })
    .onConflictDoUpdate({
      target: [cartItems.userId, cartItems.productId],
      set: { quantity: sql`LEAST(${cartItems.quantity} + ${quantity}::int, ${limit}::int)` },
    });
}

export async function setCartQuantity(userId: string, input: unknown): Promise<void> {
  const { productId, quantity } = await parseAvailableLine(input);
  await getDb()
    .update(cartItems)
    .set({ quantity })
    .where(and(eq(cartItems.userId, userId), eq(cartItems.productId, productId)));
}

export async function removeFromCart(userId: string, productId: unknown): Promise<void> {
  const id = lineInput.shape.productId.parse(productId);
  await getDb().delete(cartItems).where(and(eq(cartItems.userId, userId), eq(cartItems.productId, id)));
}

export async function getCart(userId: string) {
  const rows = await getDb().select().from(cartItems).where(eq(cartItems.userId, userId));
  const products = new Map(
    (await getProductsByIds(rows.map((row) => row.productId))).map((product) => [product.id, product]),
  );
  const lines = rows
    .flatMap((row) => {
      const product = products.get(row.productId);
      if (!product) return [];
      return [{ product, quantity: row.quantity, isAvailable: product.isOnSale && product.stock >= row.quantity }];
    })
    .sort((a, b) => a.product.name.localeCompare(b.product.name));
  return {
    lines,
    totalPaise: lines.reduce((sum, line) => sum + line.product.pricePaise * line.quantity, 0),
    canCheckout: lines.length > 0 && lines.every((line) => line.isAvailable),
  };
}

export async function countCartItems(userId: string): Promise<number> {
  const [row] = await getDb()
    .select({ count: sql<number>`COALESCE(SUM(${cartItems.quantity}), 0)::int` })
    .from(cartItems)
    .where(eq(cartItems.userId, userId));
  return row?.count ?? 0;
}

/**
 * Empties the cart and returns its lines in one statement. If checkout is
 * submitted twice, the second one finds an empty cart, so only one order is made.
 */
export async function takeCart(tx: Executor, userId: string): Promise<StockLine[]> {
  return tx
    .delete(cartItems)
    .where(eq(cartItems.userId, userId))
    .returning({ productId: cartItems.productId, quantity: cartItems.quantity });
}
