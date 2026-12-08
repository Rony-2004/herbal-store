import { integer, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { users } from "../auth/schema";

export const imageKind = pgEnum("image_kind", ["product", "payment_screenshot", "payment_qr"]);

// Base64 lives in its own table so product and order lists never load image data.
export const images = pgTable("images", {
  id: uuid().primaryKey().defaultRandom(),
  kind: imageKind().notNull(),
  mime: text().notNull(),
  base64: text().notNull(),
  byteSize: integer("byte_size").notNull(),
  ownerId: uuid("owner_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
