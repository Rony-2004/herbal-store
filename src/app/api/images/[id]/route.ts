import { getCurrentUser } from "@/modules/auth";
import { readImage } from "@/modules/media";
import { isUuid } from "@/shared/format";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const image = isUuid(id) ? await readImage(id, getCurrentUser) : null;
  if (!image) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });

  return new Response(new Uint8Array(image.body), {
    headers: {
      "Content-Type": image.mime,
      // A new upload always gets a new id, so product pictures can be cached
      // for good. The QR code and payment screenshots are never cached.
      "Cache-Control": image.isPublic ? "public, max-age=31536000, immutable" : "private, no-store",
    },
  });
}
