import type { Config } from "@netlify/functions";
import { getDb, jsonResponse, normalizeRowIds, readJsonBody } from "../lib/helpers.ts";

export default async (req: Request) => {
  const db = getDb();

  if (req.method === "GET") {
    const rows = await db.sql`SELECT * FROM order_cancellations ORDER BY id DESC`;
    return jsonResponse({
      success: true,
      cancellations: rows.map((r) => normalizeRowIds(r)),
    });
  }

  if (req.method === "POST") {
    const body = await readJsonBody(req);
    const orderCode = String(body.order_code || "").trim();
    const customerName = String(body.customer_name || "").trim();
    const customerPhone = String(body.customer_phone || "").trim();
    const productName = String(body.product_name || "").trim();
    const reason = String(body.reason || "").trim();
    const createdTs = Number(body.timestamp) > 1e11 ? Math.round(Number(body.timestamp)) : Date.now();

    if (!orderCode || !reason) {
      return jsonResponse({ success: false, message: "تکایە کۆدی داواکاری و هۆکاری پەشیمانبوونەوە بنووسە." }, 400);
    }

    const matchingOrders = /^\d+$/.test(orderCode)
      ? await db.sql`SELECT id, created_at, created_timestamp, status FROM orders WHERE order_code = ${orderCode} OR id = ${Number(orderCode)} LIMIT 1`
      : await db.sql`SELECT id, created_at, created_timestamp, status FROM orders WHERE order_code = ${orderCode} LIMIT 1`;

    const orderRow = matchingOrders[0] || null;
    const orderId = orderRow ? Number(orderRow.id) : null;

    if (orderRow) {
      const orderTs = Number(orderRow.created_timestamp || 0) || new Date(orderRow.created_at).getTime();
      if (orderTs && (Date.now() - orderTs) > 8 * 60 * 60 * 1000) {
        return jsonResponse({ success: false, message: "ماوەی ٨ کاژمێر بەسەرچووە، ناتوانرێت ئەم داواکارییە هەڵبوەشێنرێتەوە." }, 400);
      }
    }

    const client = await db.pool.connect();
    try {
      await client.query("BEGIN");
      const res = await client.query(
        `INSERT INTO order_cancellations (
           order_id, order_code, customer_name, customer_phone, product_name, reason, status, created_timestamp
         )
         VALUES ($1, $2, $3, $4, $5, $6, 'Pending', $7)
         RETURNING id`,
        [orderId, orderCode, customerName, customerPhone, productName, reason, createdTs]
      );
      if (orderId !== null) {
        await client.query(
          `UPDATE orders SET status = 'Cancellation Requested' WHERE id = $1`,
          [orderId]
        );
      }
      await client.query("COMMIT");

      return jsonResponse({
        success: true,
        cancellation_id: Number(res.rows[0].id),
        message: "داواکاری پەشیمانبوونەوەکەت بە سەرکەوتوویی تۆمارکرا و نێردرا بۆ بەڕێوەبەرایەتی.",
      }, 201);
    } catch (err) {
      await client.query("ROLLBACK");
      return jsonResponse({ success: false, message: `هەڵە لە تۆمارکردندا: ${err}` }, 500);
    } finally {
      client.release();
    }
  }

  return jsonResponse({ success: false, message: "Method not allowed" }, 405);
};

export const config: Config = {
  path: ["/api/cancellations"],
};
