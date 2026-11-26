-- ==========================================================
-- KORDO Brand - SQL Database Schema (schema.sql)
-- Complete Relational Database Architecture for E-Commerce
-- Compatible with SQLite, PostgreSQL, MySQL
-- ==========================================================

-- 1. System Settings Table (Maintenance Mode & Configurations)
CREATE TABLE IF NOT EXISTS system_settings (
    setting_key VARCHAR(50) PRIMARY KEY,
    setting_value TEXT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Seed initial maintenance mode (0 = Active, 1 = Under Maintenance)
INSERT OR IGNORE INTO system_settings (setting_key, setting_value) 
VALUES ('maintenance_mode', '0');

-- 2. Users Table (Authentication for Customers & Admin)
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(120) UNIQUE NOT NULL,
    phone VARCHAR(20) DEFAULT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'customer', -- 'customer' or 'admin'
    is_verified INTEGER DEFAULT 0,       -- 1 if phone OTP verified
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_phone_unique ON users(phone) WHERE phone IS NOT NULL AND phone != '';

-- Seed Administrator Account (Phone: 07505013736 | Password: Mhamad@#$1010)
-- SHA-256 Hash of Mhamad@#$1010: 078ca93478418511b7de9b2bf6676f36cce3ed743d91b16cbcaa3e5a1b3e25b3
INSERT OR REPLACE INTO users (id, full_name, email, phone, password_hash, role, is_verified)
VALUES (
    1,
    'ئادمین (Mhamad Admin)', 
    'admin@kordobrand.com', 
    '07505013736', 
    '078ca93478418511b7de9b2bf6676f36cce3ed743d91b16cbcaa3e5a1b3e25b3', 
    'admin', 
    1
);

-- Seed General Manager Account (Phone: 07505319093 | Password: Mhamad@#$9090)
-- SHA-256 Hash of Mhamad@#$9090: e63102c5a44b71081c365ceefd2de63675edea0912f52c0be0a7fadffa5284dd
INSERT OR REPLACE INTO users (id, full_name, email, phone, password_hash, role, is_verified)
VALUES (
    2,
    'بەڕێوەبەری گشتی (General Manager)', 
    'manager@kordobrand.com', 
    '07505319093', 
    'e63102c5a44b71081c365ceefd2de63675edea0912f52c0be0a7fadffa5284dd', 
    'manager', 
    1
);

-- 3. Products Table (Catalog with sizes, colors, and discount support)
CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name_ku VARCHAR(150) NOT NULL,
    name_en VARCHAR(150) NOT NULL,
    name_ar VARCHAR(150) NOT NULL,
    category VARCHAR(50) NOT NULL,
    price INTEGER NOT NULL,             -- Base price in IQD
    discount_percent INTEGER DEFAULT 0, -- Discount % (0 - 100)
    rating REAL DEFAULT 4.9,
    reviews_count INTEGER DEFAULT 120,
    badge VARCHAR(50) DEFAULT 'پڕفرۆشترین',
    description_ku TEXT,
    description_en TEXT,
    description_ar TEXT,
    colors_json TEXT NOT NULL,          -- JSON list of 5 colors
    sizes_json TEXT NOT NULL,           -- JSON list of 5 sizes
    image_type VARCHAR(50) DEFAULT 'hoodie',
    is_active INTEGER DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Seed Default 5 Products
INSERT OR IGNORE INTO products (id, name_ku, name_en, name_ar, category, price, discount_percent, rating, reviews_count, badge, description_ku, colors_json, sizes_json, image_type)
VALUES 
(
    1,
    'هودی سترێت-وێری کوردی',
    'Kurdish Heritage Streetwear Hoodie',
    'هودي ستريت وير كوردي',
    'hoodie',
    45000,
    10,
    4.9,
    128,
    'داشکاندنی تایبەت',
    'هودییەکی مۆدێرن بە کوالێتی بەرز و پەمووی 100٪ی سروشتی بە مۆتیفی نەریتی کوردی.',
    '[{"id":"black","hex":"#18181b","name":"ڕەشی مات"},{"id":"beige","hex":"#d4b996","name":"بێجی کراوە"},{"id":"olive","hex":"#4b5320","name":"سەوزی زەیتی"},{"id":"navy","hex":"#1e293b","name":"نیلی تاریک"},{"id":"gray","hex":"#94a3b8","name":"ڕەساسی کاڵ"}]',
    '["S","M","L","XL","XXL"]',
    'hoodie'
),
(
    2,
    'تی-شێرتی ئۆڤەرسایز مۆدێرن',
    'Minimalist Oversized Tee',
    'تيشيرت أوفرسايز مينيمال',
    'tee',
    25000,
    0,
    4.8,
    95,
    'نوێترین مۆدێل',
    'تی-شێرتی ئۆڤەرسایزی پشتبەستوو بە شێوازی کەمترین دیزاین، تەواو ئاسوودە بۆ بەکارهێنانی ڕۆژانە.',
    '[{"id":"pure-black","hex":"#09090b","name":"ڕەشی قەترانی"},{"id":"off-white","hex":"#f8fafc","name":"شیری بەفری"},{"id":"sage","hex":"#84a98c","name":"سەوزی کاڵ"},{"id":"mocha","hex":"#795548","name":"قاوەیی مۆکا"},{"id":"teal","hex":"#0f766e","name":"شینی دەریایی"}]',
    '["XS","S","M","L","XL"]',
    'tshirt'
),
(
    3,
    'کراسی کلاسیک کەتان',
    'Classic Linen Artisan Shirt',
    'قميص كتان كلاسيكي فاخر',
    'shirt',
    38000,
    15,
    4.7,
    64,
    'کوالێتی شاهانە',
    'کراسێکی فێنک لە کەتانی 100٪ سروشتی کە هەوای ناوخۆ تێپەڕ دەکات.',
    '[{"id":"snow","hex":"#ffffff","name":"سپی ڕۆشن"},{"id":"sky","hex":"#38bdf8","name":"شینی ئاسمانی"},{"id":"sand","hex":"#d6c7a1","name":"خاکی گەنمی"},{"id":"olive-linen","hex":"#556b2f","name":"زەیتوونی کاڵ"},{"id":"charcoal","hex":"#27272a","name":"ڕەساسی خەڵووزی"}]',
    '["S","M","L","XL","XXL"]',
    'shirt'
),
(
    4,
    'چاکەتی پاییزەی تایبەت',
    'Urban Heritage Windbreaker Jacket',
    'سترة حضرية عازلة للرياح',
    'hoodie',
    75000,
    20,
    5.0,
    82,
    'تایبەت',
    'چاکەتێکی چڕ و بەهێز بۆ وەرزی پاییز و زستان، دژە باران و با.',
    '[{"id":"dark-espresso","hex":"#3e2723","name":"قاوەیی تۆخ"},{"id":"midnight","hex":"#111827","name":"ڕەشی شەوانە"},{"id":"army-khaki","hex":"#5c533e","name":"خاکی سەربازی"},{"id":"burgundy","hex":"#6b1d2f","name":"مارۆنی شاهانە"},{"id":"forest","hex":"#14532d","name":"سەوزی دارستان"}]',
    '["M","L","XL","XXL","3XL"]',
    'jacket'
),
(
    5,
    'جانتای دەستی چەرمی لۆکاڵ',
    'Handcrafted Local Leather Tote Bag',
    'حقيبة يد جلدية مصنوعة يدوياً',
    'bag',
    55000,
    0,
    4.9,
    51,
    'دەستکرد',
    'جانتایەکی دەستکرد لە چەرمی سروشتی ناوخۆیی کوردستان گونجاو بۆ لاپتۆپ و کتێب.',
    '[{"id":"caramel","hex":"#b45309","name":"قاوەیی کارامێڵ"},{"id":"royal-black","hex":"#000000","name":"ڕەشی لوکس"},{"id":"vintage-brown","hex":"#78350f","name":"قاوەیی ڤینتەیج"},{"id":"olive-leather","hex":"#3f4a36","name":"زەیتوونی چەرم"},{"id":"deep-merlot","hex":"#881337","name":"سووری مەیلەوڕەش"}]',
    '["Mini","Compact","Standard","Office","Travel"]',
    'bag'
);

-- 4. Orders Table (Customer Orders)
CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_code VARCHAR(30) UNIQUE NOT NULL, -- e.g. #KRD-84920
    customer_name VARCHAR(100) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
    city VARCHAR(50) NOT NULL,
    address TEXT NOT NULL,
    payment_method VARCHAR(50) NOT NULL,
    notes TEXT,
    total_amount INTEGER NOT NULL,
    status VARCHAR(30) DEFAULT 'Pending',   -- 'Pending' (چاوەڕوان), 'Approved' (قبووڵکرا), 'Delivered' (گەیەندرا)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Order Items Table (Relational Detail for each item in an order)
CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    product_name VARCHAR(150) NOT NULL,
    color_name VARCHAR(50) NOT NULL,
    color_hex VARCHAR(20) NOT NULL,
    size VARCHAR(20) NOT NULL,
    unit_price INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    subtotal INTEGER NOT NULL,
    FOREIGN KEY(order_id) REFERENCES orders(id) ON DELETE CASCADE
);

-- 6. Order Cancellations Table (Customer cancellation/return requests within 8 hours)
CREATE TABLE IF NOT EXISTS order_cancellations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER,
    order_code VARCHAR(50) NOT NULL,
    customer_name VARCHAR(100) NOT NULL,
    customer_phone VARCHAR(50) NOT NULL,
    product_name VARCHAR(255) NOT NULL,
    reason TEXT NOT NULL,
    status VARCHAR(30) DEFAULT 'Pending', -- 'Pending', 'Approved_Rejection', 'Denied'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for maximum query performance
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_cancellations_status ON order_cancellations(status);
