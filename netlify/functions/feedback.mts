import type { Config } from "@netlify/functions";
import { getDb, jsonResponse, normalizeRowIds, readJsonBody } from "../lib/helpers.ts";

export default async (req: Request) => {
  const db = getDb();

  if (req.method === "GET") {
    const rows = await db.sql`SELECT * FROM feedback_messages ORDER BY id DESC LIMIT 100`;
    return jsonResponse({ success: true, messages: rows.map((r) => normalizeRowIds(r)) });
  }

  if (req.method === "POST") {
    const body = await readJsonBody(req);
    const name = String(body.name || "").trim();
    const phone = String(body.phone || "").trim();
    const type = String(body.type || "inquiry").trim();
    const message = String(body.message || "").trim();

    if (!message) {
      return jsonResponse({ success: false, message: "تکایە پەیامەکەت بنووسە!" }, 400);
    }

    const [inserted] = await db.sql`
      INSERT INTO feedback_messages (name, phone, type, message)
      VALUES (${name}, ${phone}, ${type}, ${message})
      RETURNING id, created_at
    `;
    return jsonResponse({
      success: true,
      id: Number(inserted.id),
      created_at: inserted.created_at,
      message: "پەیامەکەت بە سەرکەوتوویی نێردرا!",
    }, 201);
  }

  return jsonResponse({ success: false, message: "Method not allowed" }, 405);
};

export const config: Config = {
  path: ["/api/feedback"],
};
