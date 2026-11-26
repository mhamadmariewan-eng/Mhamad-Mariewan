import { createHash } from "node:crypto";
import { getDatabase } from "@netlify/database";

export function getDb() {
  return getDatabase();
}

export function sha256(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

export function jsonResponse(data: unknown, status = 200): Response {
  return Response.json(data, { status });
}

export async function readJsonBody(req: Request): Promise<Record<string, any>> {
  try {
    const text = await req.text();
    if (!text) return {};
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function normalizePhone(val: unknown): string {
  if (val === undefined || val === null) return "";
  const arabicDigits = "٠١٢٣٤٥٦٧٨٩";
  const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
  const normalized = String(val)
    .replace(/[٠-٩]/g, (d) => String(arabicDigits.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(persianDigits.indexOf(d)));
  let cleaned = normalized.replace(/[\s\-+]/g, "");
  if (cleaned.startsWith("964")) {
    cleaned = "0" + cleaned.slice(3);
  }
  return cleaned;
}

export function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== "string" || !raw.trim()) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/**
 * Convert Postgres BIGINT strings that fit cleanly within Number.MAX_SAFE_INTEGER to JS numbers
 * so existing strict frontend comparisons remain seamless.
 */
export function normalizeRowIds<T extends Record<string, any>>(row: T): T {
  const copy: Record<string, any> = { ...row };
  for (const key of ["id", "order_id", "product_id", "created_timestamp", "price", "discount_percent", "reviews_count", "total_amount", "unit_price", "quantity", "subtotal", "is_active", "is_verified"]) {
    if (copy[key] !== undefined && copy[key] !== null && typeof copy[key] === "string" && /^-?\d+$/.test(copy[key])) {
      const n = Number(copy[key]);
      if (Number.isSafeInteger(n)) {
        copy[key] = n;
      }
    }
  }
  return copy as T;
}
