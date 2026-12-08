import { and, eq, inArray } from "drizzle-orm";
import sharp, { type WebpOptions } from "sharp";
import { getDb, type Executor } from "@/shared/db";
import { AppError } from "@/shared/errors";
import { images } from "./schema";

export type ImageKind = (typeof images.kind.enumValues)[number];
export type PreparedImage = { base64: string; byteSize: number };

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp"]);

// Screenshots keep more detail so the UTR stays readable. The QR code is
// lossless because compression blur can stop it from scanning.
const PRESETS: Record<ImageKind, { size: number; webp: WebpOptions }> = {
  product: { size: 1000, webp: { quality: 76 } },
  payment_screenshot: { size: 1800, webp: { quality: 80 } },
  payment_qr: { size: 1200, webp: { lossless: true } },
};

/**
 * Checks and compresses an upload. The real content is decoded rather than
 * trusting the file name, and re-encoding removes metadata such as GPS location.
 * Call this before opening a transaction, because it is slow.
 */
export async function prepareImage(file: File, kind: ImageKind): Promise<PreparedImage> {
  if (file.size > MAX_UPLOAD_BYTES) throw new AppError("Each image must be 5 MB or smaller.");
  const preset = PRESETS[kind];
  const input = Buffer.from(await file.arrayBuffer());
  try {
    const image = sharp(input, { limitInputPixels: 40_000_000 });
    const { format } = await image.metadata();
    if (!format || !ALLOWED_FORMATS.has(format)) throw new Error(`Unsupported format: ${format}`);
    const output = await image
      .rotate()
      .resize({ width: preset.size, height: preset.size, fit: "inside", withoutEnlargement: true })
      .webp(preset.webp)
      .toBuffer();
    return { base64: output.toString("base64"), byteSize: output.byteLength };
  } catch {
    throw new AppError("That image could not be read. Please use a JPG, PNG or WebP file.");
  }
}

export async function saveImage(
  db: Executor,
  image: PreparedImage,
  kind: ImageKind,
  ownerId: string,
): Promise<string> {
  const [row] = await db
    .insert(images)
    .values({ ...image, kind, ownerId, mime: "image/webp" })
    .returning({ id: images.id });
  if (!row) throw new Error("Image insert returned no row");
  return row.id;
}

export async function deleteImages(db: Executor, kind: ImageKind, ids: string[]): Promise<void> {
  if (ids.length > 0) await db.delete(images).where(and(eq(images.kind, kind), inArray(images.id, ids)));
}

type Viewer = { id: string; role: "customer" | "admin" } | null;

function canView(image: { kind: ImageKind; ownerId: string }, viewer: Viewer): boolean {
  switch (image.kind) {
    case "product":
      return true;
    case "payment_qr":
      return viewer !== null;
    case "payment_screenshot":
      return viewer !== null && (viewer.role === "admin" || viewer.id === image.ownerId);
  }
}

/** Returns null for both "missing" and "not allowed", so neither can be told apart. */
export async function readImage(id: string, getViewer: () => Promise<Viewer>) {
  const [meta] = await getDb()
    .select({ kind: images.kind, ownerId: images.ownerId })
    .from(images)
    .where(eq(images.id, id));
  if (!meta) return null;
  const isPublic = meta.kind === "product";
  if (!canView(meta, isPublic ? null : await getViewer())) return null;

  const [row] = await getDb()
    .select({ base64: images.base64, mime: images.mime })
    .from(images)
    .where(eq(images.id, id));
  return row ? { body: Buffer.from(row.base64, "base64"), mime: row.mime, isPublic } : null;
}
