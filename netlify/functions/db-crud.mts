import type { Config, Context } from "@netlify/functions";
import { getDb, jsonResponse, normalizeRowIds, readJsonBody, sha256 } from "../lib/helpers.ts";

const TABLE_SCHEMAS: Record<string, string[]> = {
  products: ["id", "name_ku", "name_en", "name_ar", "category", "price", "discount_percent", "description_ku", "image_url", "colors_json", "sizes_json", "is_active", "created_at"],
  orders: ["id", "order_code", "customer_name", "customer_phone", "customer_email", "city", "address", "total_amount", "payment_method", "notes", "status", "created_timestamp", "created_at"],
  order_items: ["id", "order_id", "product_id", "product_name", "color_name", "color_hex", "size", "quantity", "unit_price", "subtotal"],
  users: ["id", "full_name", "email", "phone", "password_hash", "role", "is_verified", "created_at"],
  order_cancellations: ["id", "order_id", "order_code", "customer_name", "customer_phone", "product_name", "reason", "status", "created_timestamp", "created_at"],
  system_settings: ["setting_key", "setting_value", "updated_at"],
  categories: ["key", "name_ku", "name_en", "name_ar", "created_at"],
};

function sanitizeCrudPayload(tableName: string, rawData: Record<string, any>, isInsert: boolean): Record<string, any> {
  const data = { ...rawData };

  if (tableName === "products") {
    const nameKu = String(data.name_ku || "بەرهەمی نوێ");
    if (isInsert) {
      data.name_en ??= nameKu;
      data.name_ar ??= nameKu;
      data.category ??= "hoodie";
      data.price = Number(data.price || 0);
      data.discount_percent = Number(data.discount_percent || 0);
      data.colors_json ??= JSON.stringify([{ id: "black", hex: "#18181b", name: { ku: "ڕەشی مات", en: "Matte Black", ar: "أسود مات" } }]);
      data.sizes_json ??= JSON.stringify(["S", "M", "L", "XL", "XXL"]);
    }
  } else if (tableName === "orders") {
    if ("customer_city" in data && !("city" in data)) {
      data.city = data.customer_city;
      delete data.customer_city;
    }
    if (isInsert) {
      data.city ??= "هەولێر";
      data.address ??= "-";
      data.payment_method ??= "Cash on Delivery";
      data.status ??= "Pending";
      data.created_timestamp ??= Date.now();
    }
  } else if (tableName === "order_items") {
    if ("color" in data && !("color_name" in data)) {
      data.color_name = data.color;
      delete data.color;
    }
    if (isInsert) {
      data.product_id ??= 1;
      data.color_name ??= "ڕەش";
      data.color_hex ??= "#18181b";
      data.size ??= "M";
    }
    if (data.subtotal === undefined && (data.unit_price !== undefined || data.quantity !== undefined)) {
      data.subtotal = Number(data.unit_price || 0) * Math.max(1, Number(data.quantity || 1));
    }
  } else if (tableName === "users") {
    if ("password" in data) {
      const pwd = String(data.password || "");
      delete data.password;
      if (pwd && !data.password_hash) {
        data.password_hash = sha256(pwd);
      }
    }
    if ("phone" in data && !String(data.phone || "").trim()) {
      data.phone = null;
    }
    if (isInsert && !data.password_hash) {
      data.password_hash = sha256("Kordo12345");
    }
  }

  const allowedCols = TABLE_SCHEMAS[tableName] || [];
  const filtered: Record<string, any> = {};
  for (const col of allowedCols) {
    if (col === "id" || col === "created_at" || col === "updated_at") continue;
    if (col in data) {
      filtered[col] = data[col];
    }
  }
  return filtered;
}

export default async (req: Request, context: Context) => {
  const url = new URL(req.url);
  const path = url.pathname;
  const db = getDb();

  if (req.method === "GET" && path === "/api/admin/db/tables") {
    const [u, p, o, oi, oc, ss, cat] = await Promise.all([
      db.sql`SELECT COUNT(*)::int AS cnt FROM users`,
      db.sql`SELECT COUNT(*)::int AS cnt FROM products WHERE is_active = 1`,
      db.sql`SELECT COUNT(*)::int AS cnt FROM orders`,
      db.sql`SELECT COUNT(*)::int AS cnt FROM order_items`,
      db.sql`SELECT COUNT(*)::int AS cnt FROM order_cancellations`,
      db.sql`SELECT COUNT(*)::int AS cnt FROM system_settings`,
      db.sql`SELECT COUNT(*)::int AS cnt FROM categories`,
    ]);
    return jsonResponse({
      success: true,
      tables: {
        users: u[0]?.cnt ?? 0,
        products: p[0]?.cnt ?? 0,
        orders: o[0]?.cnt ?? 0,
        order_items: oi[0]?.cnt ?? 0,
        order_cancellations: oc[0]?.cnt ?? 0,
        system_settings: ss[0]?.cnt ?? 0,
        categories: cat[0]?.cnt ?? 0,
      },
    });
  }

  const tableName = String(context.params.table || "").trim();
  if (!(tableName in TABLE_SCHEMAS)) {
    return jsonResponse({ success: false, message: "خشتەی دیاریکراو ڕێگەپێدراو نییە!" }, 403);
  }

  if (req.method === "GET") {
    let rows: Record<string, any>[];
    if (tableName === "users") {
      rows = await db.sql`SELECT id, full_name, email, phone, role, is_verified, created_at FROM users ORDER BY id DESC LIMIT 150`;
    } else if (tableName === "system_settings") {
      rows = await db.sql`SELECT * FROM system_settings ORDER BY setting_key ASC LIMIT 150`;
    } else if (tableName === "categories") {
      rows = await db.sql`SELECT * FROM categories ORDER BY created_at ASC LIMIT 150`;
    } else {
      const colsSql = TABLE_SCHEMAS[tableName].map((c) => `"${c}"`).join(", ");
      const res = await db.pool.query(`SELECT ${colsSql} FROM "${tableName}" ORDER BY id DESC LIMIT 150`);
      rows = res.rows;
    }
    return jsonResponse({
      success: true,
      table: tableName,
      rows: rows.map((r) => normalizeRowIds(r)),
    });
  }

  if (req.method === "POST") {
    const body = await readJsonBody(req);
    const rawData = body.data && typeof body.data === "object" ? body.data : body;
    const clean = sanitizeCrudPayload(tableName, rawData, true);
    const keys = Object.keys(clean);
    if (keys.length === 0) {
      return jsonResponse({ success: false, message: "هیچ خانەیەکی درووست نەدۆزرایەوە!" }, 400);
    }

    const colSql = keys.map((k) => `"${k}"`).join(", ");
    const placeholders = keys.map((_, i) => `$${i + 1}`).join(", ");
    const values = keys.map((k) => clean[k]);

    try {
      const res = await db.pool.query(
        `INSERT INTO "${tableName}" (${colSql}) VALUES (${placeholders}) RETURNING id`,
        values
      );
      return jsonResponse({ success: true, id: Number(res.rows[0]?.id || 0), message: "ڕیزبەندی نوێ زیادکرا!" }, 201);
    } catch (err) {
      return jsonResponse({ success: false, message: `هەڵەی داتابەیس: ${err}` }, 400);
    }
  }

  if (req.method === "PUT") {
    const rowIdRaw = String(context.params.id || "").trim();
    if (!/^\d+$/.test(rowIdRaw)) {
      return jsonResponse({ success: false, message: "ئایدی ڕیزبەندی هەڵەیە!" }, 400);
    }
    const rowId = Number(rowIdRaw);
    const body = await readJsonBody(req);
    const rawData = body.data && typeof body.data === "object" ? body.data : body;
    const clean = sanitizeCrudPayload(tableName, rawData, false);
    const keys = Object.keys(clean);
    if (keys.length === 0) {
      return jsonResponse({ success: false, message: "هیچ خانەیەک بۆ نوێکردنەوە نییە!" }, 400);
    }

    const setSql = keys.map((k, i) => `"${k}" = $${i + 1}`).join(", ");
    const values = [...keys.map((k) => clean[k]), rowId];

    try {
      await db.pool.query(
        `UPDATE "${tableName}" SET ${setSql} WHERE id = $${keys.length + 1}`,
        values
      );
      return jsonResponse({ success: true, message: "داتاکە لە داتابەیس نوێکرایەوە!" });
    } catch (err) {
      return jsonResponse({ success: false, message: `هەڵەی داتابەیس: ${err}` }, 400);
    }
  }

  if (req.method === "DELETE") {
    const rowIdRaw = String(context.params.id || "").trim();
    if (!/^\d+$/.test(rowIdRaw)) {
      return jsonResponse({ success: false, message: "ئایدی ڕیزبەندی هەڵەیە!" }, 400);
    }
    const rowId = Number(rowIdRaw);
    await db.pool.query(`DELETE FROM "${tableName}" WHERE id = $1`, [rowId]);
    return jsonResponse({ success: true, message: "ڕیزبەندییەکە بە سەرکەوتوویی سڕایەوە!" });
  }

  return jsonResponse({ success: false, message: "Method not allowed" }, 405);
};

export const config: Config = {
  path: [
    "/api/admin/db/tables",
    "/api/admin/db/table/:table",
    "/api/admin/db/table/:table/:id",
  ],
};
