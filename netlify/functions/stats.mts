import { getStore } from "@netlify/blobs";
import type { Config, Context } from "@netlify/functions";
import { jsonResponse } from "../lib/auth.ts";

const STATS_STORE = "emel-stats";
const STATS_KEY = "site-counters";

interface SiteStats {
  likes: number;
  clicks: number;
  visitors: number;
}

const DEFAULT_STATS: SiteStats = {
  likes: 0,
  clicks: 0,
  visitors: 0,
};

async function readStats(): Promise<SiteStats> {
  const store = getStore({ name: STATS_STORE, consistency: "strong" });
  const raw = (await store.get(STATS_KEY, { type: "json" })) as Partial<SiteStats> | null;
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_STATS };
  }
  return {
    likes: Math.max(0, Number(raw.likes) || 0),
    clicks: Math.max(0, Number(raw.clicks) || 0),
    visitors: Math.max(0, Number(raw.visitors) || 0),
  };
}

async function writeStats(stats: SiteStats): Promise<void> {
  const store = getStore({ name: STATS_STORE, consistency: "strong" });
  await store.setJSON(STATS_KEY, stats);
}

export default async (req: Request, _context: Context) => {
  try {
    if (req.method === "GET") {
      const stats = await readStats();
      return jsonResponse({ ok: true, ...stats });
    }

    if (req.method === "POST") {
      const body = (await req.json().catch(() => ({}))) as {
        action?: string;
        isNewVisitor?: boolean;
      };
      const action = String(body?.action || "").trim().toLowerCase();
      const stats = await readStats();

      if (action === "visit") {
        stats.clicks += 1;
        if (body?.isNewVisitor) {
          stats.visitors += 1;
        }
      } else if (action === "click") {
        stats.clicks += 1;
      } else if (action === "like") {
        stats.likes += 1;
      } else if (action === "unlike") {
        stats.likes = Math.max(0, stats.likes - 1);
      } else {
        return jsonResponse({ ok: false, error: "Geçersiz istatistik işlemi." }, 400);
      }

      await writeStats(stats);
      return jsonResponse({ ok: true, ...stats });
    }

    return jsonResponse({ ok: false, error: "Desteklenmeyen istek türü." }, 405);
  } catch (err) {
    console.error("stats function error:", err);
    return jsonResponse({ ok: false, error: "İstatistik işlemi sırasında hata oluştu." }, 500);
  }
};

export const config: Config = {
  path: "/api/stats",
  method: ["GET", "POST"],
};
