import { randomBytes } from "node:crypto";
import { getStore } from "@netlify/blobs";
import type { Config, Context } from "@netlify/functions";
import { jsonResponse, verifyPin } from "../lib/auth.ts";

const ACTIVITIES_STORE = "emel-activities";
const FILES_STORE = "emel-files";
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB tek istek sınırı
const MAX_CHUNKED_BYTES = 18 * 1024 * 1024; // 18 MB parçalı yükleme sınırı (Netlify 20 MB stream limiti içinde)
const MAX_TOTAL_CHUNKS = 10;

const ALLOWED_GRADES = new Set([
  "1",
  "2",
  "3",
  "4",
  "belirli-gunler",
  "gorsel-sanatlar",
  "haftalik-fasikul",
  "surec-degerlendirme",
  "etkinlikler",
  "denemeler",
]);
const STRING_GRADES = new Set([
  "belirli-gunler",
  "gorsel-sanatlar",
  "haftalik-fasikul",
  "surec-degerlendirme",
  "etkinlikler",
  "denemeler",
]);

const MIME_BY_EXT: Record<string, string> = {
  PDF: "application/pdf",
  PNG: "image/png",
  JPG: "image/jpeg",
  JPEG: "image/jpeg",
  WEBP: "image/webp",
  GIF: "image/gif",
  DOC: "application/msword",
  DOCX: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  PPT: "application/vnd.ms-powerpoint",
  PPTX: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ZIP: "application/zip",
};

const IMAGE_EXTS = new Set(["PNG", "JPG", "JPEG", "WEBP", "GIF"]);

interface ActivityRecord {
  id: string;
  baslik: string;
  sinif: number | string;
  ders: string;
  tur: string;
  dosyaTuru: string;
  dosyaYolu: string;
  dosyaBoyutu: string;
  dosyaAdi?: string;
  gorsel?: string;
  sayfaSayisi: number;
  tarih: string;
  createdAt: number;
  indirmeSayisi: number;
  aciklama: string;
  kazanim: string;
  etiketler: string[];
  isCloudUpload: boolean;
}

function formatSize(bytes: number): string {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function slugifyFileName(name: string): string {
  const trMap: Record<string, string> = {
    ç: "c", Ç: "c", ğ: "g", Ğ: "g", ı: "i", İ: "i",
    ö: "o", Ö: "o", ş: "s", Ş: "s", ü: "u", Ü: "u",
  };
  const cleaned = name
    .replace(/[çÇğĞıİöÖşŞüÜ]/g, (ch) => trMap[ch] || ch)
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned || "etkinlik-dosyasi";
}

function getFileExt(nameOrUrl: string): string {
  const raw = String(nameOrUrl || "");
  if (/drive\.google\.com\/.*\/folders\//i.test(raw)) return "DRIVE KLASÖR";
  if (/drive\.google\.com/i.test(raw)) return "DRIVE";
  const clean = raw.split("?")[0].split("#")[0];
  const parts = clean.split(".");
  if (parts.length < 2) return "DOSYA";
  const ext = (parts.pop() || "").toUpperCase();
  return ext.length > 0 && ext.length <= 5 ? ext : "LINK";
}

async function handleGet(): Promise<Response> {
  const activitiesStore = getStore({ name: ACTIVITIES_STORE, consistency: "strong" });
  const [{ blobs: itemBlobs }, { blobs: deletedBlobs }] = await Promise.all([
    activitiesStore.list({ prefix: "item/" }),
    activitiesStore.list({ prefix: "deleted/" }),
  ]);

  const rawItems = await Promise.all(
    itemBlobs.map((blob) => activitiesStore.get(blob.key, { type: "json" }) as Promise<ActivityRecord | null>)
  );

  const custom = rawItems
    .filter((item): item is ActivityRecord => item !== null && typeof item === "object" && typeof item.id === "string")
    .sort((a, b) => {
      const timeDiff = (b.createdAt || 0) - (a.createdAt || 0);
      if (timeDiff !== 0) return timeDiff;
      return (b.tarih || "").localeCompare(a.tarih || "");
    });

  const deletedIds = deletedBlobs
    .map((b) => b.key.slice("deleted/".length))
    .filter(Boolean);

  return jsonResponse({ custom, deletedIds });
}

async function handlePost(req: Request): Promise<Response> {
  const pin = req.headers.get("x-teacher-pin");
  if (!verifyPin(pin)) {
    return jsonResponse({ error: "Yetkisiz işlem. Lütfen öğretmen PIN kodu ile tekrar giriş yapın." }, 401);
  }

  const contentType = req.headers.get("content-type") || "";
  let baslik = "";
  let rawGrade = "";
  let ders = "";
  let tur = "Çalışma Kağıdı";
  let aciklama = "";
  let kazanim = "";
  let sayfaSayisi = 1;
  let mode = "file";
  let externalUrl = "";
  let uploadedFile: File | null = null;
  let uploadId = "";
  let totalChunks = 0;
  let chunkedFileName = "";
  let chunkedFileSize = 0;

  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData();
    baslik = String(form.get("baslik") || "").trim();
    rawGrade = String(form.get("sinif") || "").trim();
    ders = String(form.get("ders") || "").trim();
    tur = String(form.get("tur") || "Çalışma Kağıdı").trim() || "Çalışma Kağıdı";
    aciklama = String(form.get("aciklama") || "").trim();
    kazanim = String(form.get("kazanim") || "").trim();
    sayfaSayisi = Math.max(1, Math.min(200, Number(form.get("sayfaSayisi")) || 1));
    mode = String(form.get("mode") || "file").trim();
    externalUrl = String(form.get("externalUrl") || "").trim();
    uploadId = String(form.get("uploadId") || "").trim();
    totalChunks = Number(form.get("totalChunks")) || 0;
    chunkedFileName = String(form.get("fileName") || "").trim();
    chunkedFileSize = Number(form.get("fileSize")) || 0;
    const fileField = form.get("file");
    if (fileField instanceof File && fileField.size > 0) {
      uploadedFile = fileField;
    }
  } else {
    const body = (await req.json()) as Record<string, unknown>;
    baslik = String(body.baslik || "").trim();
    rawGrade = String(body.sinif || "").trim();
    ders = String(body.ders || "").trim();
    tur = String(body.tur || "Çalışma Kağıdı").trim() || "Çalışma Kağıdı";
    aciklama = String(body.aciklama || "").trim();
    kazanim = String(body.kazanim || "").trim();
    sayfaSayisi = Math.max(1, Math.min(200, Number(body.sayfaSayisi) || 1));
    mode = String(body.mode || "link").trim();
    externalUrl = String(body.externalUrl || "").trim();
    uploadId = String(body.uploadId || "").trim();
    totalChunks = Number(body.totalChunks) || 0;
    chunkedFileName = String(body.fileName || "").trim();
    chunkedFileSize = Number(body.fileSize) || 0;
  }

  if (!baslik || !ders || !ALLOWED_GRADES.has(rawGrade)) {
    return jsonResponse({ error: "Lütfen başlık, sınıf/bölüm ve ders/sekme alanlarını eksiksiz doldurun." }, 400);
  }
  if (!aciklama) {
    aciklama = baslik;
  }

  const id = `etk-${Date.now()}-${randomBytes(3).toString("hex")}`;
  const today = new Date().toISOString().slice(0, 10);
  const sinifVal = STRING_GRADES.has(rawGrade) ? rawGrade : Number(rawGrade);

  let dosyaYolu = "";
  let dosyaTuru = "PDF";
  let dosyaBoyutu = "Harici Dosya";
  let dosyaAdi: string | undefined;
  let gorsel: string | undefined;

  if (mode === "chunked") {
    if (
      !/^[a-z0-9_-]{8,64}$/i.test(uploadId) ||
      !Number.isInteger(totalChunks) ||
      totalChunks < 1 ||
      totalChunks > MAX_TOTAL_CHUNKS ||
      chunkedFileSize <= 0 ||
      chunkedFileSize > MAX_CHUNKED_BYTES
    ) {
      return jsonResponse(
        { error: "Parçalı dosya yükleme bilgileri geçersiz veya 18 MB sınırını aşıyor." },
        400
      );
    }

    const originalName = chunkedFileName || `${id}.pdf`;
    const safeFileName = slugifyFileName(originalName);
    dosyaTuru = getFileExt(originalName);
    dosyaBoyutu = formatSize(chunkedFileSize);
    dosyaAdi = originalName;
    const resolvedMime = MIME_BY_EXT[dosyaTuru] || "application/octet-stream";

    const filesStore = getStore({ name: FILES_STORE, consistency: "strong" });
    await filesStore.set(id, "", {
      metadata: {
        chunked: true,
        uploadId,
        totalChunks,
        fileName: originalName.slice(0, 180),
        safeFileName: safeFileName.slice(0, 180),
        contentType: resolvedMime,
        size: chunkedFileSize,
      },
    });

    dosyaYolu = `/api/files/${id}`;
    if (IMAGE_EXTS.has(dosyaTuru)) {
      gorsel = `/api/files/${id}`;
    }
  } else if (mode === "file" || mode === "local") {
    if (!uploadedFile) {
      return jsonResponse({ error: "Lütfen yüklenecek dosyayı seçin." }, 400);
    }
    if (uploadedFile.size > MAX_UPLOAD_BYTES) {
      return jsonResponse(
        {
          error:
            "Bu tek istek boyutu 4 MB sınırını aşıyor. Lütfen sayfayı yenileyip tekrar deneyin (18 MB'a kadar otomatik parçalı yüklenir).",
        },
        413
      );
    }

    const originalName = uploadedFile.name || `${id}.pdf`;
    const safeFileName = slugifyFileName(originalName);
    dosyaTuru = getFileExt(originalName);
    dosyaBoyutu = formatSize(uploadedFile.size);
    dosyaAdi = originalName;
    const resolvedMime = MIME_BY_EXT[dosyaTuru] || "application/octet-stream";

    const filesStore = getStore({ name: FILES_STORE, consistency: "strong" });
    const bytes = await uploadedFile.arrayBuffer();
    await filesStore.set(id, bytes, {
      metadata: {
        fileName: originalName.slice(0, 180),
        safeFileName: safeFileName.slice(0, 180),
        contentType: resolvedMime,
        size: uploadedFile.size,
      },
    });

    dosyaYolu = `/api/files/${id}`;
    if (IMAGE_EXTS.has(dosyaTuru)) {
      gorsel = `/api/files/${id}`;
    }
  } else {
    if (!/^https?:\/\/.+/i.test(externalUrl)) {
      return jsonResponse({ error: "Lütfen http:// veya https:// ile başlayan geçerli bir bağlantı girin." }, 400);
    }
    dosyaYolu = externalUrl;
    dosyaTuru = getFileExt(externalUrl);
    dosyaBoyutu = "Harici Dosya";
  }

  const newActivity: ActivityRecord = {
    id,
    baslik: baslik.slice(0, 200),
    sinif: sinifVal,
    ders: ders.slice(0, 100),
    tur: tur.slice(0, 80),
    dosyaTuru,
    dosyaYolu,
    dosyaBoyutu,
    ...(dosyaAdi ? { dosyaAdi } : {}),
    ...(gorsel ? { gorsel } : {}),
    sayfaSayisi,
    tarih: today,
    createdAt: Date.now(),
    indirmeSayisi: 0,
    aciklama: aciklama.slice(0, 1000),
    kazanim: kazanim.slice(0, 400),
    etiketler: [ders.toLocaleLowerCase("tr-TR"), String(rawGrade)],
    isCloudUpload: true,
  };

  const activitiesStore = getStore({ name: ACTIVITIES_STORE, consistency: "strong" });
  await activitiesStore.setJSON(`item/${id}`, newActivity);

  return jsonResponse({ ok: true, activity: newActivity }, 201);
}

async function handleDelete(req: Request, context: Context): Promise<Response> {
  const pin = req.headers.get("x-teacher-pin");
  if (!verifyPin(pin)) {
    return jsonResponse({ error: "Yetkisiz işlem. Lütfen öğretmen PIN kodu ile tekrar giriş yapın." }, 401);
  }

  const url = new URL(req.url);
  const id = (context.params.id || url.searchParams.get("id") || "").trim();
  if (!/^[a-z0-9_-]{3,80}$/i.test(id)) {
    return jsonResponse({ error: "Geçersiz etkinlik kimliği." }, 400);
  }

  const activitiesStore = getStore({ name: ACTIVITIES_STORE, consistency: "strong" });
  const existing = await activitiesStore.get(`item/${id}`, { type: "json" });

  if (existing !== null) {
    await activitiesStore.delete(`item/${id}`);
    const filesStore = getStore({ name: FILES_STORE, consistency: "strong" });
    const fileMeta = await filesStore.getMetadata(id);
    if (fileMeta && fileMeta.metadata && fileMeta.metadata.chunked === true) {
      const upId = String(fileMeta.metadata.uploadId || "");
      const count = Number(fileMeta.metadata.totalChunks) || 0;
      if (upId && count > 0) {
        await Promise.all(
          Array.from({ length: count }, (_, idx) => filesStore.delete(`chunk/${upId}/${idx}`))
        );
      }
    }
    await filesStore.delete(id);
  } else {
    await activitiesStore.setJSON(`deleted/${id}`, { deletedAt: Date.now() });
  }

  return jsonResponse({ ok: true, id });
}

export default async (req: Request, context: Context) => {
  try {
    if (req.method === "GET") return await handleGet();
    if (req.method === "POST") return await handlePost(req);
    if (req.method === "DELETE") return await handleDelete(req, context);
    return jsonResponse({ error: "Desteklenmeyen istek türü." }, 405);
  } catch (err) {
    console.error("activities function error:", err);
    return jsonResponse({ error: "Sunucu işlemi sırasında bir hata oluştu." }, 500);
  }
};

export const config: Config = {
  path: ["/api/activities", "/api/activities/:id"],
  method: ["GET", "POST", "DELETE"],
};
