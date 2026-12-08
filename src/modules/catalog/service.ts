import { and, asc, desc, eq, gt, gte, ilike, inArray, isNull, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { deleteImages, prepareImage, saveImage } from "@/modules/media";
import { getDb, type Executor } from "@/shared/db";
import { AppError } from "@/shared/errors";
import { parseRupees, todayInIndia } from "@/shared/format";
import { productImages, products } from "./schema";

export type Product = typeof products.$inferSelect;
export type StockLine = { productId: string; quantity: number };

export const PAGE_SIZE = 24;
export const MAX_PRODUCT_IMAGES = 3;

const text = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required.`).max(max, `${label} is too long.`);

const price = (label: string) =>
  z.string().transform((value, ctx) => {
    const paise = parseRupees(value);
    if (paise === null || paise === 0) {
      ctx.addIssue({ code: "custom", message: `${label} must be an amount like 199 or 199.50.` });
      return z.NEVER;
    }
    return paise;
  });

const stockCount = z
  .string()
  .regex(/^\d{1,6}$/, "Stock must be a whole number, 0 or more.")
  .transform(Number);

const productInput = z
  .object({
    name: text("Name", 120),
    category: text("Category", 60),
    description: text("Description", 4000),
    ingredients: text("Ingredients", 4000),
    howToUse: text("How to use", 4000),
    warnings: text("Warnings", 4000),
    batchNo: text("Batch number", 60),
    expiryDate: z.iso.date("Enter a valid expiry date."),
    manufacturer: text("Manufacturer", 160),
    licenceNo: z.string().trim().max(80, "Licence number is too long.").default(""),
    mrpPaise: price("MRP"),
    pricePaise: price("Selling price"),
    stock: stockCount,
    isVisible: z.literal("on").optional().transform((value) => value === "on"),
  })
  .refine((p) => p.pricePaise <= p.mrpPaise, "Selling price cannot be more than the MRP.");

/** What customers may see and buy. Products stop selling on their expiry date. */
function onSale(): SQL | undefined {
  return and(
    isNull(products.deletedAt),
    eq(products.isVisible, true),
    gt(products.expiryDate, todayInIndia()),
  );
}

const coverImageId = sql<string | null>`(
  SELECT pi.image_id FROM product_images pi
  WHERE pi.product_id = "products"."id" ORDER BY pi.position LIMIT 1
)`;

const cardColumns = {
  id: products.id,
  name: products.name,
  category: products.category,
  mrpPaise: products.mrpPaise,
  pricePaise: products.pricePaise,
  stock: products.stock,
  expiryDate: products.expiryDate,
  isVisible: products.isVisible,
  imageId: coverImageId,
};

export async function listProducts(filter: { search?: string; category?: string; page?: number }) {
  const conditions = [onSale()];
  const search = filter.search?.trim().slice(0, 100);
  if (search) {
    // Escape LIKE wildcards so "100%" is searched for literally.
    const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
    conditions.push(or(ilike(products.name, pattern), ilike(products.ingredients, pattern)));
  }
  if (filter.category) conditions.push(eq(products.category, filter.category));

  const rows = await getDb()
    .select(cardColumns)
    .from(products)
    .where(and(...conditions))
    .orderBy(desc(products.createdAt), asc(products.id))
    .limit(PAGE_SIZE + 1)
    .offset(((filter.page ?? 1) - 1) * PAGE_SIZE);
  return { items: rows.slice(0, PAGE_SIZE), hasMore: rows.length > PAGE_SIZE };
}

export async function listCategories(): Promise<string[]> {
  const rows = await getDb()
    .selectDistinct({ category: products.category })
    .from(products)
    .where(onSale())
    .orderBy(asc(products.category));
  return rows.map((row) => row.category);
}

export async function listProductsForAdmin() {
  return getDb()
    .select(cardColumns)
    .from(products)
    .where(isNull(products.deletedAt))
    .orderBy(desc(products.createdAt));
}

async function findProduct(where: SQL | undefined) {
  const [product] = await getDb().select().from(products).where(where);
  if (!product) return null;
  const rows = await getDb()
    .select({ imageId: productImages.imageId })
    .from(productImages)
    .where(eq(productImages.productId, product.id))
    .orderBy(asc(productImages.position));
  return { ...product, imageIds: rows.map((row) => row.imageId) };
}

export const getProduct = (id: string) => findProduct(and(eq(products.id, id), onSale()));
export const getProductForAdmin = (id: string) =>
  findProduct(and(eq(products.id, id), isNull(products.deletedAt)));

/** Products by id, each marked with whether it can still be bought. */
export async function getProductsByIds(ids: string[]) {
  if (ids.length === 0) return [];
  return getDb()
    .select({ ...cardColumns, isOnSale: sql<boolean>`(${onSale()})` })
    .from(products)
    .where(inArray(products.id, ids));
}

async function attachImages(tx: Executor, productId: string, imageIds: string[], start: number) {
  if (imageIds.length === 0) return;
  await tx
    .insert(productImages)
    .values(imageIds.map((imageId, index) => ({ productId, imageId, position: start + index })));
}

const prepareAll = (files: File[]) => Promise.all(files.map((file) => prepareImage(file, "product")));

export async function createProduct(input: unknown, files: File[], adminId: string): Promise<string> {
  const data = productInput.parse(input);
  if (files.length === 0) throw new AppError("Add at least one picture.");
  if (files.length > MAX_PRODUCT_IMAGES) throw new AppError(`Add at most ${MAX_PRODUCT_IMAGES} pictures.`);
  const prepared = await prepareAll(files);

  return getDb().transaction(async (tx) => {
    const [product] = await tx.insert(products).values(data).returning({ id: products.id });
    if (!product) throw new Error("Product insert returned no row");
    const imageIds: string[] = [];
    for (const image of prepared) imageIds.push(await saveImage(tx, image, "product", adminId));
    await attachImages(tx, product.id, imageIds, 0);
    return product.id;
  });
}

export async function updateProduct(
  id: string,
  input: unknown,
  changes: { newFiles: File[]; removeImageIds: string[]; originalStock: unknown },
  adminId: string,
): Promise<void> {
  const { stock, ...data } = productInput.parse(input);
  const originalStock = stockCount.parse(changes.originalStock);
  if (changes.newFiles.length > MAX_PRODUCT_IMAGES) {
    throw new AppError(`Add at most ${MAX_PRODUCT_IMAGES} pictures.`);
  }
  const prepared = await prepareAll(changes.newFiles);

  await getDb().transaction(async (tx) => {
    // Apply the change in stock, not the typed total. Otherwise an order placed
    // while the form was open would have its reserved stock added back.
    const delta = stock - originalStock;
    const [updated] = await tx
      .update(products)
      .set({ ...data, stock: sql`${products.stock} + ${delta}::int` })
      .where(
        and(
          eq(products.id, id),
          isNull(products.deletedAt),
          gte(sql`${products.stock} + ${delta}::int`, 0),
        ),
      )
      .returning({ id: products.id });
    if (!updated) {
      throw new AppError("Stock changed while you were editing, or the product was deleted. Reload and try again.");
    }

    const current = await tx
      .select({ imageId: productImages.imageId, position: productImages.position })
      .from(productImages)
      .where(eq(productImages.productId, id));
    // Only images that belong to this product can be removed.
    const removed = current.filter((row) => changes.removeImageIds.includes(row.imageId));
    const total = current.length - removed.length + prepared.length;
    if (total === 0) throw new AppError("Keep at least one picture.");
    if (total > MAX_PRODUCT_IMAGES) throw new AppError(`A product can have at most ${MAX_PRODUCT_IMAGES} pictures.`);

    await deleteImages(tx, "product", removed.map((row) => row.imageId));
    const imageIds: string[] = [];
    for (const image of prepared) imageIds.push(await saveImage(tx, image, "product", adminId));
    await attachImages(tx, id, imageIds, Math.max(-1, ...current.map((row) => row.position)) + 1);
  });
}

export async function deleteProduct(id: string): Promise<void> {
  await getDb()
    .update(products)
    .set({ deletedAt: new Date() })
    .where(and(eq(products.id, id), isNull(products.deletedAt)));
}

// Always lock products in the same order, so two orders cannot deadlock.
const inLockOrder = (lines: StockLine[]) =>
  [...lines].sort((a, b) => (a.productId < b.productId ? -1 : 1));

/**
 * Takes stock inside the caller's transaction. The check and the update are one
 * statement, so two customers cannot both buy the last item.
 */
export async function reserveStock(tx: Executor, lines: StockLine[]) {
  const reserved = [];
  for (const { productId, quantity } of inLockOrder(lines)) {
    const [product] = await tx
      .update(products)
      .set({ stock: sql`${products.stock} - ${quantity}::int` })
      .where(and(eq(products.id, productId), onSale(), gte(products.stock, quantity)))
      .returning({ name: products.name, batchNo: products.batchNo, unitPaise: products.pricePaise });
    if (!product) {
      const [found] = await tx.select({ name: products.name }).from(products).where(eq(products.id, productId));
      throw new AppError(`${found?.name ?? "A product"} is not available in that quantity. Please update your cart.`);
    }
    reserved.push({ productId, quantity, ...product });
  }
  return reserved;
}

export async function restoreStock(tx: Executor, lines: StockLine[]): Promise<void> {
  for (const { productId, quantity } of inLockOrder(lines)) {
    await tx
      .update(products)
      .set({ stock: sql`${products.stock} + ${quantity}::int` })
      .where(eq(products.id, productId));
  }
}
