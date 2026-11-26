import type { Config } from "@netlify/functions";
import { getDb, jsonResponse, normalizePhone, normalizeRowIds, readJsonBody, sha256 } from "../lib/helpers.ts";

export default async (req: Request) => {
  const url = new URL(req.url);
  const path = url.pathname;
  const db = getDb();

  if (req.method === "GET" && path === "/api/admin/users") {
    const rows = await db.sql`
      SELECT id, full_name, email, phone, role, is_verified, created_at
      FROM users
      ORDER BY id DESC
    `;
    const users = rows.map((r) => normalizeRowIds(r));
    return jsonResponse({ success: true, users });
  }

  if (req.method === "GET" && path === "/api/account") {
    const idParam = Number(url.searchParams.get("id") || "");
    const emailParam = (url.searchParams.get("email") || "").trim().toLowerCase();

    if (!Number.isInteger(idParam) && !emailParam) {
      return jsonResponse({ success: false, message: "زانیاری هەژمار نەدۆزرایەوە." }, 400);
    }

    const useId = Number.isInteger(idParam) && idParam > 0 && idParam < 100000000000;
    const rows = useId
      ? await db.sql`
          SELECT id, full_name, email, phone, role, is_verified, created_at
          FROM users
          WHERE id = ${idParam}
          LIMIT 1
        `
      : await db.sql`
          SELECT id, full_name, email, phone, role, is_verified, created_at
          FROM users
          WHERE LOWER(email) = ${emailParam}
          LIMIT 1
        `;

    if (rows.length === 0) {
      return jsonResponse({ success: false, message: "هەژمارەکە لە داتابەیس نەدۆزرایەوە." }, 404);
    }

    const user = normalizeRowIds(rows[0]);
    user.name = user.full_name;
    user.phone = user.phone || "";
    return jsonResponse({ success: true, user });
  }

  if (req.method === "PUT" && path === "/api/account") {
    const body = await readJsonBody(req);
    const idParam = Number(body.id || 0);
    const currentEmail = String(body.current_email || body.currentEmail || "").trim().toLowerCase();
    const fullName = String(body.full_name || body.fullName || "").trim();
    const nextEmail = String(body.email || "").trim().toLowerCase();
    const nextPhone = normalizePhone(body.phone || "");
    const currentPassword = String(body.current_password || body.currentPassword || "");
    const newPassword = String(body.new_password || body.newPassword || "");

    if (fullName.length < 2) {
      return jsonResponse({ success: false, message: "تکایە ناوی تەواو بنووسە (بەلایەنی کەم ٢ پیت)." }, 400);
    }
    if (!nextEmail || !nextEmail.includes("@")) {
      return jsonResponse({ success: false, message: "تکایە ئیمەیڵێکی درووست بنووسە." }, 400);
    }

    const useId = Number.isInteger(idParam) && idParam > 0 && idParam < 100000000000;
    const existingRows = useId
      ? await db.sql`SELECT * FROM users WHERE id = ${idParam} LIMIT 1`
      : (currentEmail
          ? await db.sql`SELECT * FROM users WHERE LOWER(email) = ${currentEmail} LIMIT 1`
          : []);

    if (existingRows.length === 0) {
      return jsonResponse({ success: false, message: "هەژمارەکە نەدۆزرایەوە." }, 404);
    }

    const existing = existingRows[0];
    const targetId = Number(existing.id);

    const dupEmail = await db.sql`
      SELECT id FROM users WHERE LOWER(email) = ${nextEmail} AND id <> ${targetId} LIMIT 1
    `;
    if (dupEmail.length > 0) {
      return jsonResponse({ success: false, message: "ئەم ئیمەیڵە لەلایەن هەژمارێکی ترەوە بەکاردێت!" }, 409);
    }

    const phoneVal = nextPhone || null;
    if (phoneVal) {
      const dupPhone = await db.sql`
        SELECT id FROM users WHERE phone = ${phoneVal} AND id <> ${targetId} LIMIT 1
      `;
      if (dupPhone.length > 0) {
        return jsonResponse({ success: false, message: "ئەم ژمارەی مۆبایلە لەلایەن هەژمارێکی ترەوە بەکاردێت!" }, 409);
      }
    }

    let nextPasswordHash = existing.password_hash;
    if (newPassword) {
      if (newPassword.length < 6) {
        return jsonResponse({ success: false, message: "وشەی نهێنی نوێ دەبێت بەلایەنی کەم ٦ پیت یان ژمارە بێت." }, 400);
      }
      if (!currentPassword || sha256(currentPassword) !== existing.password_hash) {
        return jsonResponse({ success: false, message: "وشەی نهێنی ئێستا هەڵەیە!" }, 401);
      }
      nextPasswordHash = sha256(newPassword);
    }

    const [updated] = await db.sql`
      UPDATE users
      SET full_name = ${fullName},
          email = ${nextEmail},
          phone = ${phoneVal},
          password_hash = ${nextPasswordHash}
      WHERE id = ${targetId}
      RETURNING id, full_name, email, phone, role, is_verified, created_at
    `;

    const safeUser = normalizeRowIds(updated);
    safeUser.name = safeUser.full_name;
    safeUser.phone = safeUser.phone || "";
    return jsonResponse({
      success: true,
      message: "زانیاری هەژمارەکەت بە سەرکەوتوویی نوێ کرایەوە ✓",
      user: safeUser,
    });
  }

  if (req.method !== "POST") {
    return jsonResponse({ success: false, message: "Method not allowed" }, 405);
  }

  const body = await readJsonBody(req);

  if (path === "/api/register") {
    const fullName = String(body.fullName || body.full_name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = normalizePhone(body.phone || "");
    const password = String(body.password || "");

    if (!fullName || !email || !password) {
      return jsonResponse({ success: false, message: "تکایە هەموو خانەکان بە درووستی پڕبکەرەوە." }, 400);
    }

    const phoneVal = phone || null;
    const existing = phoneVal
      ? await db.sql`SELECT id FROM users WHERE LOWER(email) = ${email} OR phone = ${phoneVal} LIMIT 1`
      : await db.sql`SELECT id FROM users WHERE LOWER(email) = ${email} LIMIT 1`;
    if (existing.length > 0) {
      return jsonResponse({ success: false, message: "ئەم ئیمەیڵە یان ژمارەی مۆبایلە پێشتر تۆمارکراوە!" }, 400);
    }

    try {
      const [inserted] = await db.sql`
        INSERT INTO users (full_name, email, phone, password_hash, role, is_verified)
        VALUES (${fullName}, ${email}, ${phoneVal}, ${sha256(password)}, 'customer', 1)
        RETURNING id, full_name, email, phone, role, created_at
      `;
      return jsonResponse({
        success: true,
        message: "هەژمارەکەت بە سەرکەوتوویی دروستکرا!",
        user: {
          id: Number(inserted.id),
          name: inserted.full_name,
          full_name: inserted.full_name,
          email: inserted.email,
          phone: inserted.phone || "",
          role: inserted.role,
          created_at: inserted.created_at,
        },
      }, 201);
    } catch (err) {
      return jsonResponse({ success: false, message: "ئەم ئیمەیڵە پێشتر تۆمارکراوە!" }, 400);
    }
  }

  if (path === "/api/login") {
    const identifier = String(body.identifier || "").trim();
    const password = String(body.password || "");
    const cleanedPhone = normalizePhone(identifier);
    const lowerEmail = identifier.toLowerCase();
    const pwHash = sha256(password);

    const rows = await db.sql`
      SELECT id, full_name, email, phone, role
      FROM users
      WHERE (phone = ${identifier} OR phone = ${cleanedPhone} OR LOWER(email) = ${lowerEmail})
        AND password_hash = ${pwHash}
      LIMIT 1
    `;

    if (rows.length === 0) {
      return jsonResponse({ success: false, message: "ژمارەی مۆبایل/ئیمەیڵ یان وشەی نهێنی هەڵەیە!" }, 401);
    }

    const user = normalizeRowIds(rows[0]);
    user.name = user.full_name;
    const payload: Record<string, any> = {
      success: true,
      message: `بەخێربێیت ${user.full_name}!`,
      user,
    };
    if (user.role === "manager") {
      payload.managerToken = "KORDO_MANAGER_SUPER_SECRET_TOKEN_2026";
    } else if (user.role === "admin") {
      payload.adminToken = "KORDO_ADMIN_SUPER_SECRET_TOKEN_2024";
    }
    return jsonResponse(payload);
  }

  if (path === "/api/admin/login") {
    const identifier = String(body.phone || body.identifier || "").trim();
    const password = String(body.password || "");
    const cleanedPhone = normalizePhone(identifier);
    const pwHash = sha256(password);

    const rows = await db.sql`
      SELECT id, full_name, email, phone, role
      FROM users
      WHERE role = 'admin'
        AND (phone = ${cleanedPhone} OR LOWER(email) = ${identifier.toLowerCase()})
        AND password_hash = ${pwHash}
      LIMIT 1
    `;
    if (rows.length === 0) {
      return jsonResponse({ success: false, message: "ژمارە یان پاسوۆردی ئادمین هەڵەیە!" }, 401);
    }
    const admin = normalizeRowIds(rows[0]);
    return jsonResponse({
      success: true,
      message: "چوونەژوورەوەی ئادمین بە سەرکەوتوویی ئەنجامدرا.",
      adminToken: "KORDO_ADMIN_SUPER_SECRET_TOKEN_2024",
      admin: { name: admin.full_name, phone: admin.phone, role: "admin" },
    });
  }

  if (path === "/api/manager/login") {
    const identifier = String(body.phone || body.identifier || "").trim();
    const password = String(body.password || "");
    const cleanedPhone = normalizePhone(identifier);
    const pwHash = sha256(password);

    const rows = await db.sql`
      SELECT id, full_name, email, phone, role
      FROM users
      WHERE role = 'manager'
        AND (phone = ${cleanedPhone} OR LOWER(email) = ${identifier.toLowerCase()})
        AND password_hash = ${pwHash}
      LIMIT 1
    `;
    if (rows.length === 0) {
      return jsonResponse({ success: false, message: "ژمارە یان پاسوۆردی بەڕێوەبەر هەڵەیە!" }, 401);
    }
    const manager = normalizeRowIds(rows[0]);
    return jsonResponse({
      success: true,
      message: "چوونەژوورەوەی بەڕێوەبەر بە سەرکەوتوویی ئەنجامدرا.",
      managerToken: "KORDO_MANAGER_SUPER_SECRET_TOKEN_2026",
      manager: { name: manager.full_name, phone: manager.phone, role: "manager" },
    });
  }

  return jsonResponse({ success: false, message: "Endpoint not found" }, 404);
};

export const config: Config = {
  path: ["/api/login", "/api/register", "/api/account", "/api/admin/login", "/api/manager/login", "/api/admin/users"],
};
