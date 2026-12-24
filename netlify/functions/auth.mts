import type { Config, Context } from "@netlify/functions";
import { isUsingDefaultPin, jsonResponse, verifyPin } from "../lib/auth.ts";

export default async (req: Request, _context: Context) => {
  try {
    const body = (await req.json()) as { pin?: string };
    const ok = verifyPin(body?.pin);
    if (!ok) {
      return jsonResponse({ ok: false, error: "Hatalı PIN girdiniz, tekrar deneyin." }, 401);
    }
    return jsonResponse({
      ok: true,
      usingDefaultPin: isUsingDefaultPin(),
    });
  } catch {
    return jsonResponse({ ok: false, error: "Geçersiz giriş isteği." }, 400);
  }
};

export const config: Config = {
  path: "/api/auth",
  method: ["POST"],
};
