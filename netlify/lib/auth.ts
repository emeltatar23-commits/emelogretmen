import { createHash, timingSafeEqual } from "node:crypto";

const DEFAULT_PIN = "1234";

export function isUsingDefaultPin(): boolean {
  const configured = Netlify.env.get("TEACHER_PIN");
  return !configured || !configured.trim();
}

export function verifyPin(submitted: string | null | undefined): boolean {
  if (typeof submitted !== "string" || !submitted.trim()) {
    return false;
  }
  const configured = Netlify.env.get("TEACHER_PIN");
  const expected = configured && configured.trim() ? configured.trim() : DEFAULT_PIN;

  const submittedHash = createHash("sha256").update(submitted.trim()).digest();
  const expectedHash = createHash("sha256").update(expected).digest();
  return timingSafeEqual(submittedHash, expectedHash);
}

export function jsonResponse(
  data: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...extraHeaders,
    },
  });
}
