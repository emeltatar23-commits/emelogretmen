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

interface FileBlobMeta {
  fileName?: string;
  safeFileName?: string;
  contentType?: string;
  size?: number;
  chunked?: boolean;
  uploadId?: string;
  totalChunks?: number;
}

export default async (req: Request, context: Context) => {
  const id = (context.params.id || "").trim();
  if (!/^etk-[a-z0-9-]+$/i.test(id)) {
    return new Response("Geçersiz dosya adresi.", { status: 400 });
  }

  const filesStore = getStore({ name: FILES_STORE, consistency: "strong" });
  const metaResult = await filesStore.getMetadata(id);

  if (metaResult === null) {
    return new Response("Dosya bulunamadı.", { status: 404 });
  }

  const meta = (metaResult.metadata || {}) as FileBlobMeta;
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

  if (typeof meta.size === "number" && meta.size > 0) {
    headers.set("content-length", String(meta.size));
  }

  if (req.method === "HEAD") {
    return new Response(null, { status: 200, headers });
  }

  if (meta.chunked === true && meta.uploadId && typeof meta.totalChunks === "number" && meta.totalChunks > 0) {
    const uploadId = meta.uploadId;
    const totalChunks = meta.totalChunks;

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          for (let i = 0; i < totalChunks; i++) {
            const chunkBuf = await filesStore.get(`chunk/${uploadId}/${i}`, { type: "arrayBuffer" });
            if (chunkBuf === null) {
              controller.error(new Error(`Eksik dosya parçası: ${i}`));
              return;
            }
            controller.enqueue(new Uint8Array(chunkBuf));
          }
          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });

    return new Response(stream, { status: 200, headers });
  }

  const data = await filesStore.get(id, { type: "arrayBuffer" });
  if (data === null) {
    return new Response("Dosya bulunamadı.", { status: 404 });
  }

  return new Response(data, { status: 200, headers });
};

export const config: Config = {
  path: "/api/files/:id",
  method: ["GET", "HEAD"],
};
