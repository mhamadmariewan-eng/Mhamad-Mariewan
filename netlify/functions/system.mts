import type { Config } from "@netlify/functions";
import { getDb, jsonResponse, readJsonBody } from "../lib/helpers.ts";

export default async (req: Request) => {
  const url = new URL(req.url);
  const db = getDb();

  if (req.method === "GET" && url.pathname === "/api/system/status") {
    try {
      const rows = await db.sql`
        SELECT setting_value FROM system_settings WHERE setting_key = 'maintenance_mode' LIMIT 1
      `;
      const isMaintenance = Boolean(rows[0] && rows[0].setting_value === "1");
      return jsonResponse({ success: true, maintenance_mode: isMaintenance });
    } catch (err) {
      return jsonResponse({ success: false, maintenance_mode: false, error: String(err) }, 500);
    }
  }

  if (req.method === "POST" && url.pathname === "/api/admin/system/maintenance") {
    const body = await readJsonBody(req);
    const enable = Boolean(body.maintenance_mode);
    const val = enable ? "1" : "0";

    await db.sql`
      INSERT INTO system_settings (setting_key, setting_value, updated_at)
      VALUES ('maintenance_mode', ${val}, NOW())
      ON CONFLICT (setting_key)
      DO UPDATE SET setting_value = EXCLUDED.setting_value, updated_at = NOW()
    `;

    const message = enable
      ? "سیستەم ڕاگیرا (Maintenance Mode چالاککرا)"
      : "سیستەم کرایەوە (چالاکە)";
    return jsonResponse({ success: true, maintenance_mode: enable, message });
  }

  return jsonResponse({ success: false, message: "Method not allowed" }, 405);
};

export const config: Config = {
  path: ["/api/system/status", "/api/admin/system/maintenance"],
};
