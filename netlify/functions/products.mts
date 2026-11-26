import type { Config, Context } from "@netlify/functions";
import { getDb, jsonResponse, normalizeRowIds, readJsonBody, safeJsonParse } from "../lib/helpers.ts";

export default async (req: Request, context: Context) => {
  const db = getDb();

  if (req.method === "GET") {
    const rows = await db.sql`
      SELECT * FROM products WHERE is_active = 1 ORDER BY id ASC
    `;
    const products = rows.map((row) => {
      const p = normalizeRowIds(row);
      const colors = safeJsonParse<any[]>(p.colors_json, []);
      const sizes = safeJsonParse<string[]>(p.sizes_json, ["S", "M", "L", "XL", "XXL"]);
      const gallery = safeJsonParse<string[]>(p.gallery_json, []);
      const discount = Number(p.discount_percent || 0);
      const price = Number(p.price || 0);
      return {
        ...p,
        colors,
        sizes,
        gallery,
        images: gallery,
        final_price: discount > 0 ? Math.round(price * (1 - discount / 100)) : price,
      };
    });
    return jsonResponse({ success: true, products });
  }

  if (req.method === "POST") {
    const body = await readJsonBody(req);
    const prodId = body.id !== undefined && body.id !== null && /^\d+$/.test(String(body.id))
      ? Number(body.id)
      : null;
    const name_ku = String(body.name_ku || (typeof body.name === "object" ? body.name?.ku : body.name) || "").trim();
    const name_en = String(body.name_en || (typeof body.name === "object" ? body.name?.en : name_ku) || name_ku).trim();
    const name_ar = String(body.name_ar || (typeof body.name === "object" ? body.name?.ar : name_ku) || name_ku).trim();

    let category = body.categoryKey || body.category || "hoodie";
    if (typeof category === "object" && category !== null) {
      category = category.key || category.ku || "hoodie";
    }
    const price = Number(body.price || 0);
    const discount = Number(body.discount_percent || 0);
    let badge = body.badge || "نوێ";
    if (typeof badge === "object" && badge !== null) {
      badge = badge.ku || "نوێ";
    }
    const desc_ku = String(body.description_ku || (typeof body.description === "object" ? body.description?.ku : "") || "");
    const colors = Array.isArray(body.colors) ? body.colors : [];
    const sizes = Array.isArray(body.sizes) && body.sizes.length > 0 ? body.sizes : ["S", "M", "L", "XL", "XXL"];
    const img_type = String(body.image_type || body.imageSvg || "hoodie");
    const image_url = body.image_url || body.image || null;
    const gallery = Array.isArray(body.gallery) ? body.gallery : (Array.isArray(body.images) ? body.images : []);

    if (!name_ku || Number.isNaN(price) || price < 0) {
      return jsonResponse({ success: false, message: "تکایە ناو و نرخی بەرهەم دیاری بکە!" }, 400);
    }

    const colorsJson = JSON.stringify(colors);
    const sizesJson = JSON.stringify(sizes);
    const galleryJson = JSON.stringify(gallery);

    let savedId: number;
    if (prodId !== null) {
      const [row] = await db.sql`
        INSERT INTO products (
          id, name_ku, name_en, name_ar, category, price, discount_percent, badge,
          description_ku, colors_json, sizes_json, image_type, image_url, gallery_json, is_active
        )
        VALUES (
          ${prodId}, ${name_ku}, ${name_en}, ${name_ar}, ${String(category)}, ${Math.round(price)}, ${Math.round(discount)}, ${String(badge)},
          ${desc_ku}, ${colorsJson}, ${sizesJson}, ${img_type}, ${image_url}, ${galleryJson}, 1
        )
        ON CONFLICT (id) DO UPDATE SET
          name_ku = EXCLUDED.name_ku,
          name_en = EXCLUDED.name_en,
          name_ar = EXCLUDED.name_ar,
          category = EXCLUDED.category,
          price = EXCLUDED.price,
          discount_percent = EXCLUDED.discount_percent,
          badge = EXCLUDED.badge,
          description_ku = EXCLUDED.description_ku,
          colors_json = EXCLUDED.colors_json,
          sizes_json = EXCLUDED.sizes_json,
          image_type = EXCLUDED.image_type,
          image_url = EXCLUDED.image_url,
          gallery_json = EXCLUDED.gallery_json,
          is_active = 1
        RETURNING id
      `;
      savedId = Number(row.id);
    } else {
      const [row] = await db.sql`
        INSERT INTO products (
          name_ku, name_en, name_ar, category, price, discount_percent, badge,
          description_ku, colors_json, sizes_json, image_type, image_url, gallery_json, is_active
        )
        VALUES (
          ${name_ku}, ${name_en}, ${name_ar}, ${String(category)}, ${Math.round(price)}, ${Math.round(discount)}, ${String(badge)},
          ${desc_ku}, ${colorsJson}, ${sizesJson}, ${img_type}, ${image_url}, ${galleryJson}, 1
        )
        RETURNING id
      `;
      savedId = Number(row.id);
    }

    return jsonResponse({ success: true, product_id: savedId, message: "بەرهەمی نوێ بە سەرکەوتوویی زیادکرا!" }, 201);
  }

  if (req.method === "PUT") {
    const idRaw = String(context.params.id || "").trim();
    if (!/^\d+$/.test(idRaw)) {
      return jsonResponse({ success: false, message: "ئایدی بەرهەم هەڵەیە!" }, 400);
    }
    const prodId = Number(idRaw);
    const body = await readJsonBody(req);
    const price = Math.round(Number(body.price || 0));
    const discount = Math.round(Number(body.discount_percent || 0));

    if ("colors" in body || "name_ku" in body || "image_url" in body || "image" in body || "sizes" in body) {
      const name_ku = String(body.name_ku || "").trim();
      let category = body.categoryKey || body.category || "hoodie";
      if (typeof category === "object" && category !== null) {
        category = category.key || category.ku || "hoodie";
      }
      const desc_ku = String(body.description_ku || "");
      const colors = Array.isArray(body.colors) ? body.colors : [];
      const image_url = body.image_url || body.image || null;
      const gallery = Array.isArray(body.gallery) ? body.gallery : (Array.isArray(body.images) ? body.images : []);
      const sizes = Array.isArray(body.sizes) && body.sizes.length > 0 ? body.sizes : null;

      await db.sql`
        UPDATE products SET
          name_ku = COALESCE(NULLIF(${name_ku}, ''), name_ku),
          category = ${String(category)},
          price = ${price},
          discount_percent = ${discount},
          description_ku = ${desc_ku},
          colors_json = ${JSON.stringify(colors)},
          sizes_json = COALESCE(${sizes ? JSON.stringify(sizes) : null}, sizes_json),
          image_url = ${image_url},
          gallery_json = ${JSON.stringify(gallery)}
        WHERE id = ${prodId}
      `;
    } else {
      await db.sql`
        UPDATE products SET price = ${price}, discount_percent = ${discount} WHERE id = ${prodId}
      `;
    }

    return jsonResponse({ success: true, message: `زانیاری و نرخەکانی بەرهەم #${prodId} نوێکرایەوە!` });
  }

  if (req.method === "DELETE") {
    const idRaw = String(context.params.id || "").trim();
    if (!/^\d+$/.test(idRaw)) {
      return jsonResponse({ success: false, message: "ئایدی بەرهەم هەڵەیە!" }, 400);
    }
    const prodId = Number(idRaw);
    await db.sql`UPDATE products SET is_active = 0 WHERE id = ${prodId}`;
    return jsonResponse({ success: true, message: `بەرهەم #${prodId} بە سەرکەوتوویی سڕایەوە!` });
  }

  return jsonResponse({ success: false, message: "Method not allowed" }, 405);
};

export const config: Config = {
  path: ["/api/products", "/api/products/:id"],
};
