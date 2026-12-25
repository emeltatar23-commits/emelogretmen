// Emel Öğretmen - Bulut Depolama İstemcisi (Netlify Functions + Netlify Blobs)
// Ayrıca eski tarayıcı-içi (localStorage / IndexedDB) yüklemeleri buluta aktarmayı destekler.

(function () {
  const API_BASE = "/api";
  const SINGLE_UPLOAD_LIMIT = 3.5 * 1024 * 1024; // 3.5 MB (tek istek)
  const CHUNK_SIZE = 3 * 1024 * 1024; // 3 MB parçalar
  const MAX_UPLOAD_BYTES = 18 * 1024 * 1024; // 18 MB (parçalı yükleme ile)

  // Eski yerel kayıt anahtarları (yalnızca tek seferlik buluta aktarım için)
  const LEGACY_DB_NAME = "EmelOgretmenFilesDB";
  const LEGACY_STORE_NAME = "files";
  const LEGACY_CUSTOM_KEY = "emel_custom_activities_v1";

  let cloudCustom = [];
  let cloudDeletedIds = [];
  let cloudReady = false;
  let cloudError = null;

  function openLegacyDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB desteklenmiyor"));
        return;
      }
      const req = indexedDB.open(LEGACY_DB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(LEGACY_STORE_NAME)) {
          db.createObjectStore(LEGACY_STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function getLegacyBlob(id) {
    try {
      const db = await openLegacyDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(LEGACY_STORE_NAME, "readonly");
        const req = tx.objectStore(LEGACY_STORE_NAME).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      return null;
    }
  }

  async function deleteLegacyBlob(id) {
    try {
      const db = await openLegacyDb();
      const tx = db.transaction(LEGACY_STORE_NAME, "readwrite");
      tx.objectStore(LEGACY_STORE_NAME).delete(id);
    } catch (_) {
      // ignore
    }
  }

  function getLegacyLocalActivities() {
    try {
      const parsed = JSON.parse(localStorage.getItem(LEGACY_CUSTOM_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  async function removeLegacyLocalActivity(id) {
    const remaining = getLegacyLocalActivities().filter((item) => item.id !== id);
    if (remaining.length === 0) {
      localStorage.removeItem(LEGACY_CUSTOM_KEY);
    } else {
      localStorage.setItem(LEGACY_CUSTOM_KEY, JSON.stringify(remaining));
    }
    await deleteLegacyBlob(id);
  }

  function formatSize(bytes) {
    if (!bytes || bytes < 1024) return (bytes || 0) + " B";
    if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  }

  function slugifyFileName(name) {
    const trMap = {
      "ç": "c", "Ç": "c", "ğ": "g", "Ğ": "g", "ı": "i", "İ": "i",
      "ö": "o", "Ö": "o", "ş": "s", "Ş": "s", "ü": "u", "Ü": "u"
    };
    return String(name || "")
      .replace(/[çÇğĞıİöÖşŞüÜ]/g, (ch) => trMap[ch] || ch)
      .toLowerCase()
      .replace(/[^a-z0-9.\-_]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
  }

  function getFileExt(nameOrUrl) {
    const clean = (nameOrUrl || "").split("?")[0].split("#")[0];
    const parts = clean.split(".");
    if (parts.length < 2) return "DOSYA";
    const ext = parts.pop().toUpperCase();
    return ext.length <= 5 ? ext : "LINK";
  }

  async function loadCloudData() {
    try {
      const res = await fetch(`${API_BASE}/activities`, {
        method: "GET",
        cache: "no-store",
        headers: { Accept: "application/json" }
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      cloudCustom = Array.isArray(data.custom) ? data.custom : [];
      cloudDeletedIds = Array.isArray(data.deletedIds) ? data.deletedIds : [];
      cloudReady = true;
      cloudError = null;
      return { ok: true, custom: cloudCustom, deletedIds: cloudDeletedIds };
    } catch (err) {
      cloudReady = false;
      cloudError = err && err.message ? err.message : "Bağlantı hatası";
      return { ok: false, error: cloudError };
    }
  }

  async function verifyPin(pin) {
    try {
      const res = await fetch(`${API_BASE}/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        return {
          ok: false,
          error: data.error || "Hatalı PIN girdiniz, tekrar deneyin."
        };
      }
      return {
        ok: true,
        usingDefaultPin: Boolean(data.usingDefaultPin)
      };
    } catch (_) {
      return {
        ok: false,
        error: "Sunucuya bağlanılamadı. Lütfen canlı web sitesi (emelogretmen.netlify.app) üzerinden deneyin."
      };
    }
  }

  async function uploadFileInChunks(file, pin, onProgress) {
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
    const rand = Math.random().toString(36).slice(2, 10);
    const uploadId = `up_${Date.now()}_${rand}`;

    for (let i = 0; i < totalChunks; i++) {
      const start = i * CHUNK_SIZE;
      const end = Math.min(file.size, start + CHUNK_SIZE);
      const chunk = file.slice(start, end);

      try {
        const res = await fetch(`${API_BASE}/upload-chunk`, {
          method: "POST",
          headers: {
            "X-Teacher-Pin": pin,
            "X-Upload-Id": uploadId,
            "X-Chunk-Index": String(i),
            "X-Total-Chunks": String(totalChunks),
            "Content-Type": "application/octet-stream"
          },
          body: chunk
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          return {
            ok: false,
            status: res.status,
            error: data.error || `Dosya parçası (${i + 1}/${totalChunks}) yüklenemedi (Hata: ${res.status}).`
          };
        }
        if (typeof onProgress === "function") {
          onProgress(Math.round(((i + 1) / totalChunks) * 90), i + 1, totalChunks);
        }
      } catch (_) {
        return {
          ok: false,
          status: 0,
          error: "Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin."
        };
      }
    }

    return { ok: true, uploadId, totalChunks };
  }

  async function createActivity(formData, pin) {
    try {
      const res = await fetch(`${API_BASE}/activities`, {
        method: "POST",
        headers: { "X-Teacher-Pin": pin },
        body: formData
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok || !data.activity) {
        return {
          ok: false,
          status: res.status,
          error: data.error || `Yükleme başarısız oldu (Hata: ${res.status}).`
        };
      }
      cloudCustom = [data.activity, ...cloudCustom.filter((x) => x.id !== data.activity.id)];
      cloudReady = true;
      return { ok: true, activity: data.activity };
    } catch (_) {
      return {
        ok: false,
        status: 0,
        error: "Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin."
      };
    }
  }

  async function deleteActivity(id, pin) {
    try {
      const res = await fetch(`${API_BASE}/activities/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { "X-Teacher-Pin": pin }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        return {
          ok: false,
          status: res.status,
          error: data.error || `Silme işlemi başarısız oldu (Hata: ${res.status}).`
        };
      }
      const wasCustom = cloudCustom.some((x) => x.id === id);
      if (wasCustom) {
        cloudCustom = cloudCustom.filter((x) => x.id !== id);
      } else if (!cloudDeletedIds.includes(id)) {
        cloudDeletedIds.push(id);
      }
      return { ok: true };
    } catch (_) {
      return {
        ok: false,
        status: 0,
        error: "Sunucuya bağlanılamadı. Silme işlemi tamamlanamadı."
      };
    }
  }

  function getAllActivities() {
    const base = Array.isArray(window.EMEL_ETKINLIKLER) ? window.EMEL_ETKINLIKLER : [];
    const deleted = new Set(cloudDeletedIds);
    const seen = new Set();
    const merged = [];

    cloudCustom.forEach((item) => {
      if (item && item.id && !seen.has(item.id)) {
        seen.add(item.id);
        merged.push(item);
      }
    });

    base.forEach((item) => {
      if (item && item.id && !deleted.has(item.id) && !seen.has(item.id)) {
        seen.add(item.id);
        merged.push(item);
      }
    });

    return merged;
  }

  function exportActivitiesFile() {
    const config = window.EMEL_OGRETMEN_CONFIG || {};
    const categories = window.EMEL_KATEGORILER || {};
    const all = getAllActivities().map((item) => {
      const clone = { ...item };
      delete clone.isLocalUpload;
      return clone;
    });

    const content =
      "// Emel Öğretmen - Etkinlik ve Dosya Arşivi Yedeği\n" +
      "// Öğretmen Paneli üzerinden dışa aktarıldı.\n\n" +
      "window.EMEL_OGRETMEN_CONFIG = " + JSON.stringify(config, null, 2) + ";\n\n" +
      "window.EMEL_KATEGORILER = " + JSON.stringify(categories, null, 2) + ";\n\n" +
      "window.EMEL_ETKINLIKLER = " + JSON.stringify(all, null, 2) + ";\n";

    const blob = new Blob([content], { type: "application/javascript;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "etkinlikler-yedek.js";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function fetchSiteStats() {
    try {
      const res = await fetch(`${API_BASE}/stats`, {
        method: "GET",
        cache: "no-store",
        headers: { Accept: "application/json" }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data || !data.ok) throw new Error("Geçersiz yanıt");
      return {
        ok: true,
        likes: Math.max(0, Number(data.likes) || 0),
        clicks: Math.max(0, Number(data.clicks) || 0),
        visitors: Math.max(0, Number(data.visitors) || 0)
      };
    } catch (_) {
      return { ok: false };
    }
  }

  async function recordSiteStat(action, extra) {
    try {
      const res = await fetch(`${API_BASE}/stats`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...(extra || {}) })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data || !data.ok) throw new Error("Geçersiz yanıt");
      return {
        ok: true,
        likes: Math.max(0, Number(data.likes) || 0),
        clicks: Math.max(0, Number(data.clicks) || 0),
        visitors: Math.max(0, Number(data.visitors) || 0)
      };
    } catch (_) {
      return { ok: false };
    }
  }

  window.EmelStore = {
    SINGLE_UPLOAD_LIMIT,
    MAX_UPLOAD_BYTES,
    isCloudReady: () => cloudReady,
    getCloudError: () => cloudError,
    loadCloudData,
    verifyPin,
    uploadFileInChunks,
    createActivity,
    deleteActivity,
    fetchSiteStats,
    recordSiteStat,
    getAllActivities,
    getLegacyLocalActivities,
    getLegacyBlob,
    removeLegacyLocalActivity,
    formatSize,
    slugifyFileName,
    getFileExt,
    exportActivitiesFile
  };
})();
