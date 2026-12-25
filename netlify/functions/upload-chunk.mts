import { getStore } from "@netlify/blobs";
import type { Config, Context } from "@netlify/functions";
import { jsonResponse, verifyPin } from "../lib/auth.ts";

const FILES_STORE = "emel-files";
const MAX_CHUNK_BYTES = 4 * 1024 * 1024; // 4 MB güvenli tek istek sınırı
const MAX_TOTAL_CHUNKS = 10;

export default async (req: Request, _context: Context) => {
  try {
    const pin = req.headers.get("x-teacher-pin");
    if (!verifyPin(pin)) {
      return jsonResponse(
        { ok: false, error: "Yetkisiz işlem. Lütfen öğretmen PIN kodu ile tekrar giriş yapın." },
        401
      );
    }

    const uploadId = (req.headers.get("x-upload-id") || "").trim();
    const chunkIndex = Number(req.headers.get("x-chunk-index"));
    const totalChunks = Number(req.headers.get("x-total-chunks"));

    if (!/^[a-z0-9_-]{8,64}$/i.test(uploadId)) {
      return jsonResponse({ ok: false, error: "Geçersiz yükleme kimliği." }, 400);
    }
    if (
      !Number.isInteger(totalChunks) ||
      totalChunks < 1 ||
      totalChunks > MAX_TOTAL_CHUNKS ||
      !Number.isInteger(chunkIndex) ||
      chunkIndex < 0 ||
      chunkIndex >= totalChunks
    ) {
      return jsonResponse({ ok: false, error: "Geçersiz dosya parçası bilgisi." }, 400);
    }

    const bytes = await req.arrayBuffer();
    if (!bytes || bytes.byteLength === 0) {
      return jsonResponse({ ok: false, error: "Boş dosya parçası gönderildi." }, 400);
    }
    if (bytes.byteLength > MAX_CHUNK_BYTES) {
      return jsonResponse({ ok: false, error: "Dosya parçası boyut sınırını aşıyor." }, 413);
    }

    const filesStore = getStore({ name: FILES_STORE, consistency: "strong" });
    await filesStore.set(`chunk/${uploadId}/${chunkIndex}`, bytes);

    return jsonResponse({
      ok: true,
      uploadId,
      chunkIndex,
      size: bytes.byteLength,
    });
  } catch (err) {
    console.error("upload-chunk error:", err);
    return jsonResponse({ ok: false, error: "Dosya parçası yüklenirken sunucu hatası oluştu." }, 500);
  }
};

export const config: Config = {
  path: "/api/upload-chunk",
  method: ["POST"],
};
