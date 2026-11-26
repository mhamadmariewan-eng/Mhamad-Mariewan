-- KORDO Brand - Initial Netlify Database (Postgres) Migration

CREATE TABLE IF NOT EXISTS system_settings (
  setting_key VARCHAR(50) PRIMARY KEY,
  setting_value TEXT NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO system_settings (setting_key, setting_value)
VALUES ('maintenance_mode', '0')
ON CONFLICT (setting_key) DO NOTHING;

CREATE TABLE IF NOT EXISTS categories (
  key VARCHAR(80) PRIMARY KEY,
  name_ku VARCHAR(120) NOT NULL,
  name_en VARCHAR(120) NOT NULL,
  name_ar VARCHAR(120) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO categories (key, name_ku, name_en, name_ar) VALUES
  ('hoodie', 'هودی و چاکەت', 'Hoodies & Jackets', 'هوديات وجاكيتات'),
  ('tee', 'تی-شێرت', 'T-Shirts', 'تيشيرتات'),
  ('shirt', 'کراس', 'Shirts', 'قمصان'),
  ('bag', 'ئێکسسوارات و جانتا', 'Bags & Accessories', 'حقائب وإكسسوارات')
ON CONFLICT (key) DO NOTHING;

CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(120) UNIQUE NOT NULL,
  phone VARCHAR(20) DEFAULT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) DEFAULT 'customer',
  is_verified INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_phone_unique
  ON users (phone)
  WHERE phone IS NOT NULL AND phone <> '';

INSERT INTO users (id, full_name, email, phone, password_hash, role, is_verified)
VALUES
  (
    1,
    'ئادمین (Mhamad Admin)',
    'admin@kordobrand.com',
    '07505013736',
    '078ca93478418511b7de9b2bf6676f36cce3ed743d91b16cbcaa3e5a1b3e25b3',
    'admin',
    1
  ),
  (
    2,
    'بەڕێوەبەری گشتی (General Manager)',
    'manager@kordobrand.com',
    '07505319093',
    'e63102c5a44b71081c365ceefd2de63675edea0912f52c0be0a7fadffa5284dd',
    'manager',
    1
  )
ON CONFLICT (email) DO NOTHING;

SELECT setval(
  pg_get_serial_sequence('users', 'id'),
  GREATEST(COALESCE((SELECT MAX(id) FROM users), 1), 2)
);

CREATE TABLE IF NOT EXISTS products (
  id BIGSERIAL PRIMARY KEY,
  name_ku VARCHAR(150) NOT NULL,
  name_en VARCHAR(150) NOT NULL,
  name_ar VARCHAR(150) NOT NULL,
  category VARCHAR(80) NOT NULL,
  price INTEGER NOT NULL,
  discount_percent INTEGER DEFAULT 0,
  rating DOUBLE PRECISION DEFAULT 4.9,
  reviews_count INTEGER DEFAULT 120,
  badge VARCHAR(80) DEFAULT 'پڕفرۆشترین',
  description_ku TEXT DEFAULT '',
  description_en TEXT DEFAULT '',
  description_ar TEXT DEFAULT '',
  colors_json TEXT NOT NULL,
  sizes_json TEXT NOT NULL,
  image_type VARCHAR(50) DEFAULT 'hoodie',
  image_url TEXT,
  gallery_json TEXT,
  is_active INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO products (
  id, name_ku, name_en, name_ar, category, price, discount_percent,
  rating, reviews_count, badge, description_ku, colors_json, sizes_json, image_type
) VALUES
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
  '["Mini (مینی)","Compact (کۆمپەکت)","Standard (ستاندارد)","Office (ئۆفیس)","Travel (گەشتیاری)"]',
  'bag'
)
ON CONFLICT (id) DO NOTHING;

SELECT setval(
  pg_get_serial_sequence('products', 'id'),
  GREATEST(COALESCE((SELECT MAX(id) FROM products), 1), 5)
);

CREATE TABLE IF NOT EXISTS orders (
  id BIGSERIAL PRIMARY KEY,
  order_code VARCHAR(30) UNIQUE NOT NULL,
  customer_name VARCHAR(100) NOT NULL,
  customer_phone VARCHAR(30) NOT NULL,
  customer_email VARCHAR(120) DEFAULT '',
  city VARCHAR(80) NOT NULL,
  address TEXT NOT NULL,
  payment_method VARCHAR(50) NOT NULL,
  notes TEXT DEFAULT '',
  total_amount INTEGER NOT NULL,
  status VARCHAR(40) DEFAULT 'Pending',
  created_timestamp BIGINT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id BIGINT NOT NULL,
  product_name VARCHAR(150) NOT NULL,
  color_name VARCHAR(80) NOT NULL,
  color_hex VARCHAR(20) NOT NULL,
  size VARCHAR(40) NOT NULL,
  unit_price INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  subtotal INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS order_cancellations (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT,
  order_code VARCHAR(50) NOT NULL,
  customer_name VARCHAR(100) NOT NULL,
  customer_phone VARCHAR(50) NOT NULL,
  product_name VARCHAR(255) NOT NULL,
  reason TEXT NOT NULL,
  status VARCHAR(40) DEFAULT 'Pending',
  created_timestamp BIGINT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS feedback_messages (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(100),
  phone VARCHAR(30),
  type VARCHAR(50),
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders(customer_phone);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_cancellations_status ON order_cancellations(status);
