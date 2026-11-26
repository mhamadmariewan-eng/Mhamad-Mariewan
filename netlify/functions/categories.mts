import type { Config, Context } from "@netlify/functions";
import { getDb, jsonResponse, readJsonBody } from "../lib/helpers.ts";

export default async (req: Request, context: Context) => {
  const db = getDb();

  if (req.method === "GET") {
    const categories = await db.sql`
      SELECT key, name_ku, name_en, name_ar FROM categories ORDER BY created_at ASC
    `;
    return jsonResponse({ success: true, categories });
  }

  if (req.method === "POST") {
    const body = await readJsonBody(req);
    const name_ku = String(body.name_ku || "").trim();
    const key = String(body.key || `cat_${Date.now()}`).trim();
    const name_en = String(body.name_en || name_ku).trim();
    const name_ar = String(body.name_ar || name_ku).trim();

    if (!name_ku || !key) {
      return jsonResponse({ success: false, message: "تکایە ناوی پۆل بنووسە!" }, 400);
    }

    await db.sql`
      INSERT INTO categories (key, name_ku, name_en, name_ar)
      VALUES (${key}, ${name_ku}, ${name_en}, ${name_ar})
      ON CONFLICT (key) DO UPDATE SET
        name_ku = EXCLUDED.name_ku,
        name_en = EXCLUDED.name_en,
        name_ar = EXCLUDED.name_ar
    `;
    return jsonResponse({ success: true, category: { key, name_ku, name_en, name_ar } }, 201);
  }

  if (req.method === "DELETE") {
    const key = decodeURIComponent(String(context.params.key || "")).trim();
    if (!key) {
      return jsonResponse({ success: false, message: "کلیلی پۆل دیاری نەکراوە!" }, 400);
    }

    const countRows = await db.sql`SELECT COUNT(*)::int AS cnt FROM categories`;
    if ((countRows[0]?.cnt ?? 0) <= 1) {
      return jsonResponse({ success: false, message: "پێویستە بەلایەنی کەم یەک پۆل بمێنێتەوە!" }, 400);
    }

    await db.sql`DELETE FROM categories WHERE key = ${key}`;
    return jsonResponse({ success: true, message: `پۆلی ${key} سڕایەوە!` });
  }

  return jsonResponse({ success: false, message: "Method not allowed" }, 405);
};

export const config: Config = {
  path: ["/api/categories", "/api/categories/:key"],
};
