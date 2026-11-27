import type { Config, Context } from "@netlify/functions";
import { getDb, jsonResponse, normalizeRowIds, readJsonBody } from "../lib/helpers.ts";

async function attachOrderItems(db: ReturnType<typeof getDb>, orders: Record<string, any>[]) {
  if (orders.length === 0) return [];
  const orderIds = orders.map((o) => Number(o.id)).filter((id) => Number.isFinite(id));
  if (orderIds.length === 0) return orders;

  const itemRes = await db.pool.query(
    `SELECT * FROM order_items WHERE order_id = ANY($1::bigint[]) ORDER BY id ASC`,
    [orderIds]
  );
  const grouped = new Map<number, any[]>();
  for (const row of itemRes.rows) {
    const item = normalizeRowIds(row);
    const oid = Number(item.order_id);
    if (!grouped.has(oid)) grouped.set(oid, []);
    grouped.get(oid)!.push({
      ...item,
      name: item.product_name,
      name_ku: item.product_name,
      price: item.unit_price,
      color: { hex: item.color_hex, name: item.color_name },
    });
  }

  return orders.map((o) => ({
    ...normalizeRowIds(o),
    orderId: o.order_code,
    items: grouped.get(Number(o.id)) || [],
  }));
}

export default async (req: Request, context: Context) => {
  const url = new URL(req.url);
  const path = url.pathname;
  const db = getDb();

  // Customer order lookup (requires code, codes, phone, or email filter)
  if (req.method === "GET" && path === "/api/orders") {
    const code = (url.searchParams.get("code") || "").trim();
    const codesParam = (url.searchParams.get("codes") || "").trim();
    const phone = (url.searchParams.get("phone") || "").trim();
    const email = (url.searchParams.get("email") || "").trim().toLowerCase();

    if (!code && !codesParam && !phone && !email) {
      return jsonResponse({ success: false, message: "تکایە کۆدی داواکاری یان مۆبایل بنێرە." }, 400);
    }

    let rows: any[] = [];
    if (code) {
      rows = await db.sql`SELECT * FROM orders WHERE order_code = ${code} ORDER BY id DESC`;
    } else if (codesParam) {
      const list = codesParam.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 25);
      if (list.length > 0) {
        const res = await db.pool.query(
          `SELECT * FROM orders WHERE order_code = ANY($1::text[]) ORDER BY id DESC`,
          [list]
        );
        rows = res.rows;
      }
    } else if (phone && email) {
      rows = await db.sql`
        SELECT * FROM orders
        WHERE customer_phone LIKE ${"%" + phone + "%"}
           OR LOWER(customer_email) = ${email}
        ORDER BY id DESC LIMIT 25
      `;
    } else if (phone) {
      rows = await db.sql`
        SELECT * FROM orders WHERE customer_phone LIKE ${"%" + phone + "%"} ORDER BY id DESC LIMIT 25
      `;
    } else if (email) {
      rows = await db.sql`
        SELECT * FROM orders WHERE LOWER(customer_email) = ${email} ORDER BY id DESC LIMIT 25
      `;
    }

    const orders = await attachOrderItems(db, rows);
    return jsonResponse({ success: true, orders });
  }

  // Admin & Manager: get all orders
  if (req.method === "GET" && path === "/api/admin/orders") {
    const rows = await db.sql`SELECT * FROM orders ORDER BY id DESC`;
    const orders = await attachOrderItems(db, rows);
    return jsonResponse({ success: true, orders });
  }

  // Customer: create order atomically in Postgres transaction (requires registered account)
  if (req.method === "POST" && path === "/api/orders") {
    const body = await readJsonBody(req);
    const accountEmail = String(body.customer_email || body.account_email || "").trim().toLowerCase();
    const accountPhone = String(body.account_phone || "").trim();
    const accountUserId = Number(body.user_id || 0);
    const useNumericId = Number.isInteger(accountUserId) && accountUserId > 0 && accountUserId < 100000000000;

    if (!accountEmail && !accountPhone && !useNumericId) {
      return jsonResponse({
        success: false,
        requiresAuth: true,
        message: "بۆ ناردنی داواکاری مەرجە سەرەتا خۆت تۆمار بکەیت یان بچیتە ژوورەوە!"
      }, 401);
    }

    const verifiedUsers = useNumericId
      ? await db.sql`SELECT id, email FROM users WHERE id = ${accountUserId} LIMIT 1`
      : (accountEmail
          ? await db.sql`SELECT id, email FROM users WHERE LOWER(email) = ${accountEmail} LIMIT 1`
          : await db.sql`SELECT id, email FROM users WHERE phone = ${accountPhone} LIMIT 1`);

    if (verifiedUsers.length === 0) {
      return jsonResponse({
        success: false,
        requiresAuth: true,
        message: "هەژمارەکەت تۆمارکراو نییە! تکایە سەرەتا خۆت تۆمار بکە بۆ ناردنی داواکاری."
      }, 401);
    }

    const name = String(body.customer_name || body.name || "").trim();
    const phone = String(body.customer_phone || body.phone || "").trim();
    const email = String(verifiedUsers[0].email || accountEmail).trim().toLowerCase();
    const city = String(body.city || "").trim();
    const address = String(body.address || "").trim();
    const payment = String(body.payment_method || body.payment || "Cash on Delivery");
    const notes = String(body.notes || "");
    const items = Array.isArray(body.items) ? body.items : [];
    const total = Math.round(Number(body.total_amount ?? body.totalAmount ?? 0));
    const createdTs = Number(body.created_timestamp) > 1e11 ? Math.round(Number(body.created_timestamp)) : Date.now();
    const orderCode = String(body.order_code || body.orderId || `KRD-${Math.floor(100000 + Math.random() * 900000)}`).trim();

    if (!name || !phone || !city || !address || items.length === 0) {
      return jsonResponse({ success: false, message: "زانیاری داواکاری ناتەواوە!" }, 400);
    }

    const client = await db.pool.connect();
    try {
      await client.query("BEGIN");
      const orderRes = await client.query(
        `INSERT INTO orders (
           order_code, customer_name, customer_phone, customer_email, city, address,
           payment_method, notes, total_amount, status, created_timestamp
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'Pending', $10)
         RETURNING id, order_code, created_at, created_timestamp`,
        [orderCode, name, phone, email, city, address, payment, notes, total, createdTs]
      );
      const insertedOrder = orderRes.rows[0];
      const orderId = Number(insertedOrder.id);

      for (const item of items) {
        const prodId = /^\d+$/.test(String(item.productId ?? "")) ? Number(item.productId) : 1;
        const prodName = typeof item.name === "object" && item.name
          ? String(item.name.ku || item.name.en || "بەرهەم")
          : String(item.name || item.name_ku || "بەرهەم");
        const colorObj = item.color || {};
        const colorName = typeof colorObj.name === "object" && colorObj.name
          ? String(colorObj.name.ku || colorObj.name.en || "ڕەش")
          : String(colorObj.name || "ڕەش");
        const colorHex = String(colorObj.hex || "#18181b");
        const size = String(item.size || "L");
        const discount = Number(item.discount_percent || 0);
        const rawPrice = Number(item.price || 0);
        const unitPrice = discount > 0 ? Math.round(rawPrice * (1 - discount / 100)) : Math.round(rawPrice);
        const qty = Math.max(1, Math.round(Number(item.quantity || 1)));
        const subtotal = unitPrice * qty;

        await client.query(
          `INSERT INTO order_items (
             order_id, product_id, product_name, color_name, color_hex, size, unit_price, quantity, subtotal
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [orderId, prodId, prodName, colorName, colorHex, size, unitPrice, qty, subtotal]
        );
      }

      await client.query("COMMIT");
      return jsonResponse({
        success: true,
        order_code: insertedOrder.order_code,
        order_id: orderId,
        created_at: insertedOrder.created_at,
        created_timestamp: Number(insertedOrder.created_timestamp || createdTs),
        message: "داواکارییەکەت لە داتابەیس تۆمارکرا!",
      }, 201);
    } catch (err) {
      await client.query("ROLLBACK");
      return jsonResponse({ success: false, message: `هەڵەی تۆمارکردن: ${err}` }, 500);
    } finally {
      client.release();
    }
  }

  // Admin & Manager: update order status (supports numeric id OR order_code)
  if (req.method === "PUT" && path.endsWith("/status")) {
    const ref = decodeURIComponent(String(context.params.ref || "")).trim();
    if (!ref) {
      return jsonResponse({ success: false, message: "ناسنامەی داواکاری دیاری نەکراوە!" }, 400);
    }
    const body = await readJsonBody(req);
    const newStatus = String(body.status || "Approved");

    const rows = /^\d+$/.test(ref)
      ? await db.sql`SELECT id, order_code FROM orders WHERE id = ${Number(ref)} LIMIT 1`
      : await db.sql`SELECT id, order_code FROM orders WHERE order_code = ${ref} LIMIT 1`;
    const target = rows[0];

    if (target) {
      const targetId = Number(target.id);
      await db.sql`UPDATE orders SET status = ${newStatus} WHERE id = ${targetId}`;
      if (newStatus === "Rejected") {
        await db.sql`
          UPDATE order_cancellations
          SET status = 'Approved_Rejection'
          WHERE order_id = ${targetId} OR order_code = ${target.order_code}
        `;
      }
    } else if (newStatus === "Rejected") {
      await db.sql`
        UPDATE order_cancellations SET status = 'Approved_Rejection' WHERE order_code = ${ref}
      `;
    }

    return jsonResponse({ success: true, message: `دۆخی داواکاری (${ref}) گۆڕدرا بۆ: ${newStatus}` });
  }

  // Delete order by numeric id OR order_code
  if (req.method === "DELETE" && context.params.ref) {
    const ref = decodeURIComponent(String(context.params.ref)).trim();
    if (!ref) {
      return jsonResponse({ success: false, message: "ناسنامەی داواکاری هەڵەیە!" }, 400);
    }
    if (/^\d+$/.test(ref)) {
      await db.sql`DELETE FROM orders WHERE id = ${Number(ref)}`;
    } else {
      await db.sql`DELETE FROM orders WHERE order_code = ${ref}`;
    }
    return jsonResponse({ success: true, message: `داواکاری #${ref} بە سەرکەوتوویی سڕایەوە!` });
  }

  return jsonResponse({ success: false, message: "Method not allowed" }, 405);
};

export const config: Config = {
  path: ["/api/orders", "/api/admin/orders", "/api/admin/orders/:ref", "/api/admin/orders/:ref/status"],
};
