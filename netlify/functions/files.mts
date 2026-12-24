import { getStore } from "@netlify/blobs";
import type { Config, Context } from "@netlify/functions";

const FILES_STORE = "emel-files";

const INLINE_ALLOWED_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);

export default async (req: Request, context: Context) => {
  const id = (context.params.id || "").trim();
  if (!/^etk-[a-z0-9-]+$/i.test(id)) {
    return new Response("Geçersiz dosya adresi.", { status: 400 });
  }

  const filesStore = getStore({ name: FILES_STORE, consistency: "strong" });
  const entry = await filesStore.getWithMetadata(id, { type: "arrayBuffer" });

  if (entry === null) {
    return new Response("Dosya bulunamadı.", { status: 404 });
  }

  const meta = (entry.metadata || {}) as {
    fileName?: string;
    safeFileName?: string;
    contentType?: string;
  };

  const rawType = typeof meta.contentType === "string" ? meta.contentType : "application/octet-stream";
  const contentType = rawType === "text/html" ? "application/octet-stream" : rawType;
  const safeName = (meta.safeFileName || `${id}.bin`).replace(/["\\\r\n]/g, "");
  const originalName = (meta.fileName || safeName).replace(/[\r\n]/g, "");

  const url = new URL(req.url);
  const forceDownload = url.searchParams.get("download") === "1";
  const dispositionType = !forceDownload && INLINE_ALLOWED_TYPES.has(contentType) ? "inline" : "attachment";

  const headers = new Headers({
    "content-type": contentType,
    "content-disposition": `${dispositionType}; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(originalName)}`,
    "x-content-type-options": "nosniff",
    "cache-control": "public, max-age=31536000, immutable",
  });

  if (req.method === "HEAD") {
    return new Response(null, { status: 200, headers });
  }

  return new Response(entry.data, { status: 200, headers });
};

export const config: Config = {
  path: "/api/files/:id",
  method: ["GET", "HEAD"],
};
