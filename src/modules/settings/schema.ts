import { sql } from "drizzle-orm";
import { check, integer, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { images } from "../media/schema";

export const settings = pgTable(
  "settings",
  {
    id: integer().primaryKey().default(1),
    shopName: text("shop_name").notNull(),
    whatsappNumber: text("whatsapp_number").notNull().default(""),
    payeeName: text("payee_name").notNull().default(""),
    qrImageId: uuid("qr_image_id").references(() => images.id),
  },
  (t) => [check("settings_single_row", sql`${t.id} = 1`)],
);
