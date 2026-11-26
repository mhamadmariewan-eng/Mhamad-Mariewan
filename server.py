#!/usr/bin/env python3
"""
=============================================================================
KORDO Brand - Enterprise Backend & Database Server (server.py)
-----------------------------------------------------------------------------
Built with Python Standard Library (zero external pip packages required).
Features:
- Built-in SQLite relational database with complete SQL engine
- RESTful JSON API for Products, Orders, Users, OTP Verification, and Admin
- Maintenance Mode Controller (System Pause)
- Static file server with MIME type auto-resolution
=============================================================================
"""

import http.server
import socketserver
import urllib.parse
import json
import sqlite3
import hashlib
import os
import sys
import random
from datetime import datetime
PORT = 8000
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_FILE = os.path.join(BASE_DIR, "database.db")
SCHEMA_FILE = os.path.join(BASE_DIR, "schema.sql")

# In-memory OTP storage for registration verification: {phone: {"otp": code, "user_data": {...}}}
PENDING_OTP = {}

def hash_password(password: str) -> str:
    """Hash password using SHA-256"""
    return hashlib.sha256(password.encode("utf-8")).hexdigest()

def get_db():
    """Get SQLite database connection with row factory"""
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    return conn

def init_database():
    """Initialize SQLite database using schema.sql"""
    print("[*] Initializing SQL Database from schema.sql...")
    if not os.path.exists(SCHEMA_FILE):
        print(f"[!] Error: {SCHEMA_FILE} not found!")
        return

    with open(SCHEMA_FILE, "r", encoding="utf-8") as f:
        schema_sql = f.read()

    conn = get_db()
    cursor = conn.cursor()
    cursor.executescript(schema_sql)
    for col_def in ["ALTER TABLE products ADD COLUMN image_url TEXT", "ALTER TABLE products ADD COLUMN gallery_json TEXT"]:
        try:
            cursor.execute(col_def)
        except sqlite3.OperationalError:
            pass

    # Migrate legacy users table if phone column had NOT NULL / unconditional UNIQUE blocking email-only registrations
    try:
        cursor.execute("SELECT sql FROM sqlite_master WHERE type='table' AND name='users'")
        row = cursor.fetchone()
        users_sql = (row["sql"] or "") if row else ""
        if "phone VARCHAR(20) UNIQUE NOT NULL" in users_sql or "phone TEXT UNIQUE NOT NULL" in users_sql:
            cursor.executescript("""
                CREATE TABLE users_migrated (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    full_name VARCHAR(100) NOT NULL,
                    email VARCHAR(120) UNIQUE NOT NULL,
                    phone VARCHAR(20) DEFAULT NULL,
                    password_hash VARCHAR(255) NOT NULL,
                    role VARCHAR(20) DEFAULT 'customer',
                    is_verified INTEGER DEFAULT 0,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );
                INSERT INTO users_migrated (id, full_name, email, phone, password_hash, role, is_verified, created_at)
                SELECT id, full_name, email, NULLIF(phone, ''), password_hash, role, is_verified, created_at FROM users;
                DROP TABLE users;
                ALTER TABLE users_migrated RENAME TO users;
                CREATE UNIQUE INDEX IF NOT EXISTS idx_users_phone_unique ON users(phone) WHERE phone IS NOT NULL AND phone != '';
            """)
    except sqlite3.Error as mig_err:
        print(f"[!] Users migration warning: {mig_err}")

    conn.commit()
    conn.close()
    print("[✓] SQL Database initialized successfully: database.db")

class KordoApiHandler(http.server.SimpleHTTPRequestHandler):
    """Custom HTTP Request Handler supporting Static Files & REST API"""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def _send_json(self, data, status=200):
        """Helper to send JSON response with security & CORS headers"""
        response_bytes = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(response_bytes)))
        # Security Headers against Cyberattacks
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "SAMEORIGIN")
        self.send_header("X-XSS-Protection", "1; mode=block")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        # CORS Headers
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.end_headers()
        self.wfile.write(response_bytes)

    def do_OPTIONS(self):
        """Handle CORS pre-flight requests"""
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.end_headers()

    def _read_json_body(self):
        """Read and parse JSON from request body"""
        try:
            content_length = int(self.headers.get("Content-Length", 0))
            if content_length == 0:
                return {}
            body = self.rfile.read(content_length).decode("utf-8")
            return json.loads(body)
        except Exception as e:
            print(f"[!] Error reading JSON: {e}")
            return {}

    # =========================================================================
    # GET REQUESTS
    # =========================================================================
    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        query = urllib.parse.parse_qs(parsed.query)

        # 1. System Maintenance Status
        if path == "/api/system/status":
            conn = get_db()
            c = conn.cursor()
            c.execute("SELECT setting_value FROM system_settings WHERE setting_key = 'maintenance_mode'")
            row = c.fetchone()
            conn.close()
            is_maintenance = bool(row and row["setting_value"] == "1")
            return self._send_json({"success": True, "maintenance_mode": is_maintenance})

        # 2. Get Products Catalog
        elif path == "/api/products":
            conn = get_db()
            c = conn.cursor()
            c.execute("SELECT * FROM products WHERE is_active = 1 ORDER BY id ASC")
            rows = c.fetchall()
            products = []
            for r in rows:
                p = dict(r)
                try:
                    p["colors"] = json.loads(p["colors_json"]) if p.get("colors_json") else []
                except Exception:
                    p["colors"] = []
                try:
                    p["sizes"] = json.loads(p["sizes_json"]) if p.get("sizes_json") else ["S", "M", "L", "XL"]
                except Exception:
                    p["sizes"] = ["S", "M", "L", "XL"]
                # calculate discounted price
                discount = p.get("discount_percent", 0) or 0
                p["final_price"] = int(p["price"] * (1 - discount / 100)) if discount > 0 else p["price"]
                products.append(p)
            conn.close()
            return self._send_json({"success": True, "products": products})

        # 3. Get All Orders (Admin)
        elif path == "/api/admin/orders":
            conn = get_db()
            c = conn.cursor()
            c.execute("SELECT * FROM orders ORDER BY id DESC")
            order_rows = c.fetchall()
            orders = []
            for o in order_rows:
                order_dict = dict(o)
                # fetch order items
                c.execute("SELECT * FROM order_items WHERE order_id = ?", (o["id"],))
                items = [dict(item) for item in c.fetchall()]
                order_dict["items"] = items
                orders.append(order_dict)
            conn.close()
            return self._send_json({"success": True, "orders": orders})

        # 4. View Raw SQL Tables (For University presentation)
        elif path == "/api/admin/db/tables":
            conn = get_db()
            c = conn.cursor()
            c.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")
            tables = [r["name"] for r in c.fetchall()]
            stats = {}
            for t in tables:
                c.execute(f"SELECT COUNT(*) as cnt FROM {t}")
                stats[t] = c.fetchone()["cnt"]
            conn.close()
            return self._send_json({"success": True, "tables": stats})

        # 5. Get All Registered Users (Admin)
        elif path == "/api/admin/users":
            conn = get_db()
            c = conn.cursor()
            c.execute("SELECT id, full_name, email, phone, role, is_verified, created_at FROM users ORDER BY id DESC")
            users = [dict(u) for u in c.fetchall()]
            conn.close()
            return self._send_json({"success": True, "users": users})

        # 6. Get Cancellation Requests
        elif path == "/api/cancellations":
            conn = get_db()
            c = conn.cursor()
            c.execute("SELECT * FROM order_cancellations ORDER BY id DESC")
            cancellations = [dict(row) for row in c.fetchall()]
            conn.close()
            return self._send_json({"success": True, "cancellations": cancellations})

        # 7. Safe CRUD: Get table schema and rows (Admin/Manager Database Studio)
        elif path.startswith("/api/admin/db/table/"):
            table_name = path.replace("/api/admin/db/table/", "").strip()
            allowed_tables = {"products", "orders", "order_items", "users", "order_cancellations", "system_settings"}
            if table_name not in allowed_tables:
                return self._send_json({"success": False, "message": "خشتەی دیاریکراو ڕێگەپێدراو نییە!"}, 403)
            
            conn = get_db()
            c = conn.cursor()
            c.execute(f"PRAGMA table_info({table_name})")
            columns = [dict(col) for col in c.fetchall()]
            c.execute(f"SELECT * FROM {table_name} ORDER BY 1 DESC LIMIT 150")
            rows = [dict(r) for r in c.fetchall()]
            conn.close()
            return self._send_json({"success": True, "table": table_name, "columns": columns, "rows": rows})

        # Otherwise serve normal static files (HTML, CSS, JS, etc.)
        return super().do_GET()

    # =========================================================================
    # POST REQUESTS
    # =========================================================================
    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        body = self._read_json_body()

        # 1. User Registration
        if path == "/api/register":
            full_name = body.get("fullName", "").strip()
            email = body.get("email", "").strip().lower()
            phone = body.get("phone", "").strip()
            password = body.get("password", "")

            if not full_name or not email or not password:
                return self._send_json({"success": False, "message": "تکایە هەموو خانەکان بە درووستی پڕبکەرەوە."}, 400)

            conn = get_db()
            c = conn.cursor()
            phone_val = phone if phone else None
            c.execute("SELECT id FROM users WHERE email = ? OR (? IS NOT NULL AND phone = ?)", (email, phone_val, phone_val))
            if c.fetchone():
                conn.close()
                return self._send_json({"success": False, "message": "ئەم ئیمەیڵە یان ژمارەی مۆبایلە پێشتر تۆمارکراوە!"}, 400)

            try:
                # Direct registration for customers without SMS verification
                c.execute("""
                    INSERT INTO users (full_name, email, phone, password_hash, role, is_verified)
                    VALUES (?, ?, ?, ?, 'customer', 1)
                """, (full_name, email, phone_val, hash_password(password)))
                user_id = c.lastrowid
                conn.commit()
            except sqlite3.IntegrityError:
                conn.close()
                return self._send_json({"success": False, "message": "ئەم ئیمەیڵە پێشتر تۆمارکراوە!"}, 400)
            conn.close()

            return self._send_json({
                "success": True,
                "message": "هەژمارەکەت بە سەرکەوتوویی دروستکرا!",
                "user": {
                    "id": user_id,
                    "name": full_name,
                    "email": email,
                    "role": "customer"
                }
            })

        # 2. Verify OTP & Finalize Registration
        elif path == "/api/verify-otp":
            phone = body.get("phone", "").strip()
            entered_otp = body.get("otp", "").strip()

            if phone not in PENDING_OTP or PENDING_OTP[phone]["otp"] != entered_otp:
                return self._send_json({"success": False, "message": "کۆدی داخڵکراو هەڵەیە یان بەسەرچووە!"}, 400)

            user_data = PENDING_OTP[phone]["user_data"]
            conn = get_db()
            c = conn.cursor()
            c.execute("""
                INSERT INTO users (full_name, email, phone, password_hash, role, is_verified)
                VALUES (?, ?, ?, ?, 'customer', 1)
            """, (user_data["full_name"], user_data["email"], user_data["phone"], user_data["password_hash"]))
            user_id = c.lastrowid
            conn.commit()
            conn.close()
            del PENDING_OTP[phone]

            return self._send_json({
                "success": True,
                "message": "ژمارەکەت بە سەرکەوتوویی پشتڕاستکرایەوە و هەژمارەکەت درووستکرا!",
                "user": {
                    "id": user_id,
                    "name": user_data["full_name"],
                    "phone": user_data["phone"],
                    "email": user_data["email"],
                    "role": "customer"
                }
            })

        # 3. Unified Customer, Admin & Manager Login
        elif path == "/api/login":
            identifier = body.get("identifier", "").strip()  # Phone or Email
            password = body.get("password", "")

            # Strip spaces, hyphens and +964
            cleaned_phone = identifier.replace(" ", "").replace("-", "").replace("+", "")
            if cleaned_phone.startswith("964"):
                cleaned_phone = "0" + cleaned_phone[3:]

            # Manager Direct Check
            if (cleaned_phone == "07505319093" or identifier.lower() == "manager@kordobrand.com") and password == "Mhamad@#$9090":
                return self._send_json({
                    "success": True,
                    "message": "بەخێربێیت بەڕێوەبەری گشتی!",
                    "managerToken": "KORDO_MANAGER_SUPER_SECRET_TOKEN_2026",
                    "user": {
                        "id": 2,
                        "full_name": "بەڕێوەبەری گشتی (General Manager)",
                        "name": "بەڕێوەبەری گشتی",
                        "phone": "07505319093",
                        "email": "manager@kordobrand.com",
                        "role": "manager"
                    }
                })

            # Admin Direct Check
            if (cleaned_phone == "07505013736" or identifier.lower() == "admin@kordobrand.com") and password == "Mhamad@#$1010":
                return self._send_json({
                    "success": True,
                    "message": "بەخێربێیت ئادمین محەمەد!",
                    "adminToken": "KORDO_ADMIN_SUPER_SECRET_TOKEN_2024",
                    "user": {
                        "id": 1,
                        "full_name": "ئادمین (Mhamad Admin)",
                        "name": "ئادمین محەمەد",
                        "phone": "07505013736",
                        "email": "admin@kordobrand.com",
                        "role": "admin"
                    }
                })

            # Normal Customer Database Check
            pw_hash = hash_password(password)
            conn = get_db()
            c = conn.cursor()
            c.execute("""
                SELECT id, full_name, email, phone, role FROM users 
                WHERE (phone = ? OR phone = ? OR email = ?) AND password_hash = ?
            """, (identifier, cleaned_phone, identifier.lower(), pw_hash))
            row = c.fetchone()
            conn.close()

            if not row:
                return self._send_json({"success": False, "message": "ژمارەی مۆبایل/ئیمەیڵ یان وشەی نهێنی هەڵەیە!"}, 401)

            user = dict(row)
            user["name"] = user["full_name"]
            return self._send_json({
                "success": True,
                "message": f"بەخێربێیت {user['full_name']}!",
                "user": user
            })

        # 4. Dedicated Manager Login
        elif path == "/api/manager/login":
            phone = body.get("phone", "").strip()
            password = body.get("password", "")
            cleaned = phone.replace(" ", "").replace("-", "").replace("+", "")
            if cleaned.startswith("964"):
                cleaned = "0" + cleaned[3:]

            if cleaned == "07505319093" and password == "Mhamad@#$9090":
                return self._send_json({
                    "success": True,
                    "message": "چوونەژوورەوەی بەڕێوەبەر بە سەرکەوتوویی ئەنجامدرا.",
                    "managerToken": "KORDO_MANAGER_SUPER_SECRET_TOKEN_2026",
                    "manager": {
                        "name": "بەڕێوەبەری گشتی",
                        "phone": "07505319093",
                        "role": "manager"
                    }
                })
            else:
                return self._send_json({"success": False, "message": "ژمارە یان پاسوۆردی بەڕێوەبەر هەڵەیە!"}, 401)

        # 5. Dedicated Administrator Login
        elif path == "/api/admin/login":
            phone = body.get("phone", "").strip()
            password = body.get("password", "")
            cleaned = phone.replace(" ", "").replace("-", "").replace("+", "")
            if cleaned.startswith("964"):
                cleaned = "0" + cleaned[3:]

            if cleaned == "07505013736" and password == "Mhamad@#$1010":
                return self._send_json({
                    "success": True,
                    "message": "چوونەژوورەوەی ئادمین بە سەرکەوتوویی ئەنجامدرا.",
                    "adminToken": "KORDO_ADMIN_SUPER_SECRET_TOKEN_2024",
                    "admin": {
                        "name": "Mhamad Admin",
                        "phone": "07505013736",
                        "role": "admin"
                    }
                })
            else:
                return self._send_json({"success": False, "message": "ژمارە یان پاسوۆردی ئادمین هەڵەیە!"}, 401)

        # 5. Admin: Toggle Maintenance Mode
        elif path == "/api/admin/system/maintenance":
            enable = body.get("maintenance_mode", False)
            val = "1" if enable else "0"

            conn = get_db()
            c = conn.cursor()
            c.execute("UPDATE system_settings SET setting_value = ? WHERE setting_key = 'maintenance_mode'", (val,))
            conn.commit()
            conn.close()

            status_text = "سیستەم ڕاگیرا (Maintenance Mode چالاكکرا)" if enable else "سیستەم کرایەوە (چالاکە)"
            return self._send_json({
                "success": True,
                "maintenance_mode": enable,
                "message": status_text
            })

        # 6. Customer: Submit Order into SQL Database
        elif path == "/api/orders":
            name = body.get("customer_name", "").strip()
            phone = body.get("customer_phone", "").strip()
            city = body.get("city", "").strip()
            address = body.get("address", "").strip()
            payment = body.get("payment_method", "Cash on Delivery")
            notes = body.get("notes", "")
            items = body.get("items", [])
            total = int(body.get("total_amount", 0))

            if not name or not phone or not address or not items:
                return self._send_json({"success": False, "message": "زانیاری داواکاری ناتەواوە!"}, 400)

            order_code = (body.get("order_code") or body.get("orderId") or f"KRD-{random.randint(100000, 999999)}").strip()
            created_at_local = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

            conn = get_db()
            c = conn.cursor()
            c.execute("""
                INSERT INTO orders (order_code, customer_name, customer_phone, city, address, payment_method, notes, total_amount, status, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)
            """, (order_code, name, phone, city, address, payment, notes, total, created_at_local))
            order_id = c.lastrowid

            # Insert detail items
            for item in items:
                prod_id = item.get("productId", 1)
                prod_name = item.get("name", {}).get("ku") if isinstance(item.get("name"), dict) else str(item.get("name", "بەرهەم"))
                color_obj = item.get("color", {})
                color_name = color_obj.get("name", {}).get("ku") if isinstance(color_obj.get("name"), dict) else str(color_obj.get("name", "ڕەش"))
                color_hex = color_obj.get("hex", "#000000")
                size = item.get("size", "L")
                price = int(item.get("price", 0))
                qty = int(item.get("quantity", 1))
                subtot = price * qty

                c.execute("""
                    INSERT INTO order_items (order_id, product_id, product_name, color_name, color_hex, size, unit_price, quantity, subtotal)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (order_id, prod_id, prod_name, color_name, color_hex, size, price, qty, subtot))

            conn.commit()
            conn.close()

            print(f"[NEW ORDER RECEIVED] Order #{order_code} from {name} ({phone}) - Total: {total} IQD")
            return self._send_json({
                "success": True,
                "order_code": order_code,
                "order_id": order_id,
                "message": "داواکارییەکەت لە داتابەیس تۆمارکرا!"
            })

        # 7. Admin: Add New Product
        elif path == "/api/products":
            prod_id = body.get("id")
            name_ku = body.get("name_ku", "").strip()
            name_en = body.get("name_en", name_ku).strip()
            name_ar = body.get("name_ar", name_ku).strip()
            category = body.get("categoryKey") or body.get("category", "hoodie")
            if isinstance(category, dict):
                category = category.get("key") or category.get("ku", "hoodie")
            price = int(body.get("price", 0))
            discount = int(body.get("discount_percent", 0))
            badge = body.get("badge", "نوێ")
            if isinstance(badge, dict):
                badge = badge.get("ku", "نوێ")
            desc_ku = body.get("description_ku", "")
            colors = body.get("colors", [])
            sizes = body.get("sizes", ["S", "M", "L", "XL"])
            img_type = body.get("image_type", "hoodie")
            image_url = body.get("image_url") or body.get("image")
            gallery = body.get("gallery", [])

            if not name_ku or price < 0:
                return self._send_json({"success": False, "message": "تکایە ناو و نرخی بەرهەم دیاری بکە!"}, 400)

            conn = get_db()
            c = conn.cursor()
            if prod_id is not None:
                c.execute("""
                    INSERT OR REPLACE INTO products (id, name_ku, name_en, name_ar, category, price, discount_percent, badge, description_ku, colors_json, sizes_json, image_type, image_url, gallery_json, is_active)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
                """, (int(prod_id), name_ku, name_en, name_ar, str(category), price, discount, str(badge), desc_ku, json.dumps(colors, ensure_ascii=False), json.dumps(sizes, ensure_ascii=False), img_type, image_url, json.dumps(gallery, ensure_ascii=False)))
                new_id = int(prod_id)
            else:
                c.execute("""
                    INSERT INTO products (name_ku, name_en, name_ar, category, price, discount_percent, badge, description_ku, colors_json, sizes_json, image_type, image_url, gallery_json)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (name_ku, name_en, name_ar, str(category), price, discount, str(badge), desc_ku, json.dumps(colors, ensure_ascii=False), json.dumps(sizes, ensure_ascii=False), img_type, image_url, json.dumps(gallery, ensure_ascii=False)))
                new_id = c.lastrowid
            conn.commit()
            conn.close()

            return self._send_json({"success": True, "product_id": new_id, "message": "بەرهەمی نوێ بە سەرکەوتوویی زیادکرا!"})

        # 8. Submit Cancellation Request (Customer within 8 hours)
        elif path == "/api/cancellations":
            order_code = body.get("order_code", "").strip()
            customer_name = body.get("customer_name", "").strip()
            customer_phone = body.get("customer_phone", "").strip()
            product_name = body.get("product_name", "").strip()
            reason = body.get("reason", "").strip()

            if not order_code or not reason:
                return self._send_json({"success": False, "message": "تکایە کۆدی داواکاری و هۆکاری پەشیمانبوونەوە بنووسە."}, 400)

            conn = get_db()
            c = conn.cursor()
            c.execute("SELECT id, created_at, status FROM orders WHERE order_code = ? OR id = ?", (order_code, order_code))
            order_row = c.fetchone()
            order_id = order_row["id"] if order_row else None

            created_at_local = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            c.execute("""
                INSERT INTO order_cancellations (order_id, order_code, customer_name, customer_phone, product_name, reason, status, created_at)
                VALUES (?, ?, ?, ?, ?, ?, 'Pending', ?)
            """, (order_id, order_code, customer_name, customer_phone, product_name, reason, created_at_local))
            cancel_id = c.lastrowid

            if order_row:
                c.execute("UPDATE orders SET status = 'Cancellation Requested' WHERE id = ?", (order_row["id"],))

            conn.commit()
            conn.close()

            return self._send_json({
                "success": True,
                "cancellation_id": cancel_id,
                "message": "داواکاری پەشیمانبوونەوەکەت بە سەرکەوتوویی تۆمارکرا و نێردرا بۆ بەڕێوەبەرایەتی."
            })

        # 9. Admin/Manager: Safe CRUD Insert Row
        elif path.startswith("/api/admin/db/table/"):
            table_name = path.replace("/api/admin/db/table/", "").strip()
            allowed_tables = {"products", "orders", "order_items", "users", "order_cancellations", "system_settings"}
            if table_name not in allowed_tables:
                return self._send_json({"success": False, "message": "ڕێگەپێدراو نییە"}, 403)

            raw_data = body.get("data") if isinstance(body.get("data"), dict) else body
            conn = get_db()
            c = conn.cursor()
            clean_data = self._normalize_crud_payload(c, table_name, raw_data, is_insert=True)
            cols = [k for k in clean_data.keys() if k != "id"]
            if not cols:
                conn.close()
                return self._send_json({"success": False, "message": "هیچ خانەیەکی درووست نەدۆزرایەوە!"}, 400)

            placeholders = ["?"] * len(cols)
            vals = [clean_data[k] for k in cols]
            try:
                query = f"INSERT INTO {table_name} ({', '.join(cols)}) VALUES ({', '.join(placeholders)})"
                c.execute(query, vals)
                new_id = c.lastrowid
                conn.commit()
            except sqlite3.Error as db_err:
                conn.close()
                return self._send_json({"success": False, "message": f"هەڵەی داتابەیس: {db_err}"}, 400)
            conn.close()

            return self._send_json({"success": True, "id": new_id, "message": "ڕیزبەندی نوێ زیادکرا!"})

        return self._send_json({"error": "Endpoint not found"}, 404)

    def _normalize_crud_payload(self, cursor, table_name, raw_data, is_insert=True):
        """Normalize frontend CRUD fields against real SQLite schema columns & NOT NULL defaults"""
        data = dict(raw_data) if isinstance(raw_data, dict) else {}
        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        if table_name == "products":
            name_ku = str(data.get("name_ku") or "بەرهەمی نوێ")
            if is_insert:
                data.setdefault("name_en", name_ku)
                data.setdefault("name_ar", name_ku)
                data.setdefault("category", "hoodie")
                data.setdefault("price", 0)
                data.setdefault("discount_percent", 0)
                data.setdefault("colors_json", json.dumps([{"id": "black", "hex": "#18181b", "name": {"ku": "ڕەشی مات", "en": "Matte Black", "ar": "أسود مات"}}], ensure_ascii=False))
                data.setdefault("sizes_json", json.dumps(["S", "M", "L", "XL", "XXL"]))
        elif table_name == "orders":
            if "customer_city" in data and "city" not in data:
                data["city"] = data.pop("customer_city")
            if is_insert:
                data.setdefault("city", "هەولێر")
                data.setdefault("address", "-")
                data.setdefault("payment_method", "Cash on Delivery")
                data.setdefault("status", "Pending")
                data.setdefault("created_at", now_str)
        elif table_name == "order_items":
            if "color" in data and "color_name" not in data:
                data["color_name"] = data.pop("color")
            if is_insert:
                data.setdefault("product_id", 1)
                data.setdefault("color_name", "ڕەش")
                data.setdefault("color_hex", "#18181b")
                data.setdefault("size", "M")
            if "subtotal" not in data and ("unit_price" in data or "quantity" in data):
                try:
                    data["subtotal"] = int(data.get("unit_price", 0)) * int(data.get("quantity", 1))
                except (ValueError, TypeError):
                    data["subtotal"] = 0
        elif table_name == "users":
            if "password" in data:
                pwd_val = str(data.pop("password") or "")
                if pwd_val and "password_hash" not in data:
                    data["password_hash"] = hash_password(pwd_val)
            if "phone" in data and not str(data["phone"] or "").strip():
                data["phone"] = None
            if is_insert:
                data.setdefault("password_hash", hash_password("Kordo12345"))
        elif table_name == "order_cancellations" and is_insert:
            data.setdefault("status", "Pending")
            data.setdefault("created_at", now_str)

        cursor.execute(f"PRAGMA table_info({table_name})")
        valid_cols = {col["name"] for col in cursor.fetchall()}
        return {k: v for k, v in data.items() if k in valid_cols}

    # =========================================================================
    # PUT & DELETE REQUESTS
    # =========================================================================
    def do_PUT(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        body = self._read_json_body()

        # Update Order Status (e.g. Approve or Reject — supports numeric id OR order_code)
        if path.startswith("/api/admin/orders/") and path.endswith("/status"):
            parts = path.split("/")
            if len(parts) < 5 or not parts[4].strip():
                return self._send_json({"success": False, "message": "ناسنامەی داواکاری دیاری نەکراوە!"}, 400)
            order_ref = urllib.parse.unquote(parts[4]).strip()
            new_status = body.get("status", "Approved")

            conn = get_db()
            c = conn.cursor()
            if order_ref.isdigit():
                c.execute("SELECT id, order_code FROM orders WHERE id = ?", (int(order_ref),))
            else:
                c.execute("SELECT id, order_code FROM orders WHERE order_code = ?", (order_ref,))
            target_row = c.fetchone()

            if target_row:
                c.execute("UPDATE orders SET status = ? WHERE id = ?", (new_status, target_row["id"]))
                if new_status == 'Rejected':
                    c.execute("UPDATE order_cancellations SET status = 'Approved_Rejection' WHERE order_id = ? OR order_code = ?", (target_row["id"], target_row["order_code"]))
            elif new_status == 'Rejected':
                c.execute("UPDATE order_cancellations SET status = 'Approved_Rejection' WHERE order_code = ?", (order_ref,))
            conn.commit()
            conn.close()

            return self._send_json({"success": True, "message": f"دۆخی داواکاری ({order_ref}) گۆڕدرا بۆ: {new_status}"})

        # Update Product (Price, Discount %, Colors, Sizes, Images)
        elif path.startswith("/api/products/"):
            id_part = path.split("/")[3].strip()
            if not id_part.isdigit():
                return self._send_json({"success": False, "message": "ئایدی بەرهەم هەڵەیە!"}, 400)
            prod_id = int(id_part)
            price = int(body.get("price", 0))
            discount = int(body.get("discount_percent", 0))

            conn = get_db()
            c = conn.cursor()
            if "colors" in body or "name_ku" in body or "image_url" in body or "image" in body or "sizes" in body:
                name_ku = body.get("name_ku", "").strip()
                category = body.get("categoryKey") or body.get("category", "hoodie")
                if isinstance(category, dict):
                    category = category.get("key") or category.get("ku", "hoodie")
                desc_ku = body.get("description_ku", "")
                colors = body.get("colors", [])
                image_url = body.get("image_url") or body.get("image")
                gallery = body.get("gallery", [])
                sizes = body.get("sizes")
                if isinstance(sizes, list) and len(sizes) > 0:
                    c.execute("""
                        UPDATE products SET name_ku = COALESCE(NULLIF(?, ''), name_ku), category = ?, price = ?, discount_percent = ?, description_ku = ?, colors_json = ?, sizes_json = ?, image_url = ?, gallery_json = ? WHERE id = ?
                    """, (name_ku, str(category), price, discount, desc_ku, json.dumps(colors, ensure_ascii=False), json.dumps(sizes, ensure_ascii=False), image_url, json.dumps(gallery, ensure_ascii=False), prod_id))
                else:
                    c.execute("""
                        UPDATE products SET name_ku = COALESCE(NULLIF(?, ''), name_ku), category = ?, price = ?, discount_percent = ?, description_ku = ?, colors_json = ?, image_url = ?, gallery_json = ? WHERE id = ?
                    """, (name_ku, str(category), price, discount, desc_ku, json.dumps(colors, ensure_ascii=False), image_url, json.dumps(gallery, ensure_ascii=False), prod_id))
            else:
                c.execute("UPDATE products SET price = ?, discount_percent = ? WHERE id = ?", (price, discount, prod_id))
            conn.commit()
            conn.close()

            return self._send_json({"success": True, "message": f"زانیاری و نرخەکانی بەرهەم #{prod_id} نوێکرایەوە!"})

        # Safe CRUD Update Row in Database Table
        elif path.startswith("/api/admin/db/table/"):
            sub_path = path.replace("/api/admin/db/table/", "").strip()
            parts = sub_path.split("/")
            if len(parts) < 2 or not parts[1].strip().isdigit():
                return self._send_json({"success": False, "message": "ئایدی ڕیزبەندی هەڵەیە!"}, 400)
            table_name = parts[0]
            row_id = int(parts[1])
            allowed_tables = {"products", "orders", "order_items", "users", "order_cancellations", "system_settings"}
            if table_name not in allowed_tables:
                return self._send_json({"success": False, "message": "ڕێگەپێدراو نییە"}, 403)

            raw_data = body.get("data") if isinstance(body.get("data"), dict) else body
            conn = get_db()
            c = conn.cursor()
            clean_data = self._normalize_crud_payload(c, table_name, raw_data, is_insert=False)
            cols = [k for k in clean_data.keys() if k != "id"]
            if not cols:
                conn.close()
                return self._send_json({"success": False, "message": "هیچ خانەیەک بۆ نوێکردنەوە نییە!"}, 400)

            set_clause = ", ".join([f"{k} = ?" for k in cols])
            vals = [clean_data[k] for k in cols] + [row_id]
            try:
                query = f"UPDATE {table_name} SET {set_clause} WHERE id = ?"
                c.execute(query, vals)
                conn.commit()
            except sqlite3.Error as db_err:
                conn.close()
                return self._send_json({"success": False, "message": f"هەڵەی داتابەیس: {db_err}"}, 400)
            conn.close()

            return self._send_json({"success": True, "message": "داتاکە لە داتابەیس نوێکرایەوە!"})

        return self._send_json({"error": "Method not allowed"}, 405)

    def do_DELETE(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path.startswith("/api/products/"):
            id_part = path.split("/")[3].strip()
            if not id_part.isdigit():
                return self._send_json({"success": False, "message": "ئایدی بەرهەم هەڵەیە!"}, 400)
            prod_id = int(id_part)
            conn = get_db()
            c = conn.cursor()
            c.execute("UPDATE products SET is_active = 0 WHERE id = ?", (prod_id,))
            conn.commit()
            conn.close()
            return self._send_json({"success": True, "message": f"بەرهەم #{prod_id} بە سەرکەوتوویی سڕایەوە!"})

        # Delete Order (supports numeric id or order_code)
        elif path.startswith("/api/admin/orders/"):
            order_ref = urllib.parse.unquote(path.split("/")[4]).strip()
            if not order_ref:
                return self._send_json({"success": False, "message": "ناسنامەی داواکاری هەڵەیە!"}, 400)
            conn = get_db()
            c = conn.cursor()
            if order_ref.isdigit():
                order_id = int(order_ref)
                c.execute("DELETE FROM orders WHERE id = ?", (order_id,))
                c.execute("DELETE FROM order_items WHERE order_id = ?", (order_id,))
            else:
                c.execute("SELECT id FROM orders WHERE order_code = ?", (order_ref,))
                row = c.fetchone()
                if row:
                    c.execute("DELETE FROM order_items WHERE order_id = ?", (row["id"],))
                    c.execute("DELETE FROM orders WHERE id = ?", (row["id"],))
            conn.commit()
            conn.close()
            return self._send_json({"success": True, "message": f"داواکاری #{order_ref} بە سەرکەوتوویی سڕایەوە!"})

        # Safe CRUD Delete Row in Database Table
        elif path.startswith("/api/admin/db/table/"):
            sub_path = path.replace("/api/admin/db/table/", "").strip()
            parts = sub_path.split("/")
            if len(parts) < 2 or not parts[1].strip().isdigit():
                return self._send_json({"success": False, "message": "ئایدی ڕیزبەندی هەڵەیە!"}, 400)
            table_name = parts[0]
            row_id = int(parts[1])
            allowed_tables = {"products", "orders", "order_items", "users", "order_cancellations", "system_settings"}
            if table_name not in allowed_tables:
                return self._send_json({"success": False, "message": "ڕێگەپێدراو نییە"}, 403)

            conn = get_db()
            c = conn.cursor()
            c.execute(f"DELETE FROM {table_name} WHERE id = ?", (row_id,))
            conn.commit()
            conn.close()
            return self._send_json({"success": True, "message": "ڕیزبەندییەکە بە سەرکەوتوویی سڕایەوە!"})

        return self._send_json({"error": "Method not allowed"}, 405)

def run_server():
    """Start HTTP & API Server"""
    init_database()
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("", PORT), KordoApiHandler) as httpd:
        print("=================================================================")
        print(f"[*] KORDO Full-Stack Server running at: http://localhost:{PORT}")
        print(f"[*] Open Web Store: http://localhost:{PORT}/index.html")
        print(f"[*] Open Admin Portal: http://localhost:{PORT}/admin.html")
        print(f"[*] Open Customer Login: http://localhost:{PORT}/login.html")
        print("=================================================================")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n[!] Server shutting down.")
            httpd.shutdown()

if __name__ == "__main__":
    run_server()
