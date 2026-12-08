import { sql } from "drizzle-orm";
import { boolean, check, date, index, integer, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { images } from "../media/schema";

export const products = pgTable(
  "products",
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull(),
    category: text().notNull(),
    description: text().notNull(),
    ingredients: text().notNull(),
    howToUse: text("how_to_use").notNull(),
    warnings: text().notNull(),
    batchNo: text("batch_no").notNull(),
    expiryDate: date("expiry_date", { mode: "string" }).notNull(),
    manufacturer: text().notNull(),
    licenceNo: text("licence_no").notNull().default(""),
    // Money is whole paise everywhere, to avoid floating-point rounding.
    mrpPaise: integer("mrp_paise").notNull(),
    pricePaise: integer("price_paise").notNull(),
    stock: integer().notNull(),
    isVisible: boolean("is_visible").notNull().default(true),
    // Deleting only hides a product, because past orders still refer to it.
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("products_category").on(t.category),
    check("products_stock_not_negative", sql`${t.stock} >= 0`),
    check("products_price_valid", sql`${t.pricePaise} > 0 AND ${t.pricePaise} <= ${t.mrpPaise}`),
  ],
);

export const productImages = pgTable(
  "product_images",
  {
    productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    imageId: uuid("image_id").notNull().references(() => images.id, { onDelete: "cascade" }),
    position: integer().notNull(),
  },
  (t) => [primaryKey({ columns: [t.productId, t.imageId] })],
);
