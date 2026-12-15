-- Миграция R1 -> R2: учётные записи, способы получения, избранное и перенос старых заказов R1

BEGIN;

-- 1. Новые таблицы R2
CREATE TABLE users (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email TEXT NOT NULL UNIQUE CONSTRAINT users_email_normalized CHECK (
    btrim(email) <> ''
    AND email = lower(btrim(email))
    AND position('@' IN email) > 1
  ),
  password_hash TEXT NOT NULL CONSTRAINT users_password_hash_not_blank CHECK (btrim(password_hash) <> ''),
  name TEXT NOT NULL CONSTRAINT users_name_not_blank CHECK (btrim(name) <> ''),
  role TEXT NOT NULL DEFAULT 'customer' CONSTRAINT users_role_valid CHECK (
    role IN ('customer', 'manager', 'admin')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE delivery_methods (
  code TEXT PRIMARY KEY CONSTRAINT delivery_methods_code_not_blank CHECK (btrim(code) <> ''),
  name TEXT NOT NULL UNIQUE CONSTRAINT delivery_methods_name_not_blank CHECK (btrim(name) <> ''),
  current_price_rub INTEGER NOT NULL CONSTRAINT delivery_methods_price_non_negative CHECK (current_price_rub >= 0),
  requires_address BOOLEAN NOT NULL
);

INSERT INTO delivery_methods (code, name, current_price_rub, requires_address) VALUES
  ('pickup', 'Самовывоз (ул. Героев Хасана)', 0, false),
  ('courier', 'Курьер по Перми', 350, true);

CREATE TABLE favourites (
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, product_id)
);

-- 2. Безопасное расширение заполненной таблицы orders (сначала nullable -> backfill -> NOT NULL + ограничения)
ALTER TABLE orders
  ADD COLUMN user_id BIGINT REFERENCES users(id) ON DELETE RESTRICT,
  ADD COLUMN delivery_method_code TEXT,
  ADD COLUMN delivery_address TEXT,
  ADD COLUMN delivery_rub INTEGER;

UPDATE orders
SET
  delivery_method_code = 'pickup',
  delivery_rub = 0
WHERE delivery_method_code IS NULL;

ALTER TABLE orders
  ALTER COLUMN delivery_method_code SET NOT NULL,
  ALTER COLUMN delivery_rub SET NOT NULL,
  ADD CONSTRAINT orders_delivery_method_fk
    FOREIGN KEY (delivery_method_code) REFERENCES delivery_methods(code) ON DELETE RESTRICT,
  ADD CONSTRAINT orders_delivery_rub_non_negative CHECK (delivery_rub >= 0),
  ADD CONSTRAINT orders_delivery_consistency CHECK (
    (delivery_method_code = 'pickup' AND delivery_address IS NULL)
    OR
    (delivery_method_code <> 'pickup' AND delivery_address IS NOT NULL AND btrim(delivery_address) <> '')
  );

CREATE INDEX idx_orders_user_id ON orders (user_id) WHERE user_id IS NOT NULL;

-- 3. Демо-аккаунты (общий учебный пароль: demo1234)
INSERT INTO users (email, password_hash, name, role) VALUES
  ('customer@demo.ru', '$2b$10$DcpQOWOkWaEAAU97Lv20OuNgXgXdb5l7webmxCA3GfBdyx9qpCwym', 'Алексей Смирнов', 'customer'),
  ('manager@demo.ru', '$2b$10$DcpQOWOkWaEAAU97Lv20OuNgXgXdb5l7webmxCA3GfBdyx9qpCwym', 'Дарья Менеджер', 'manager'),
  ('admin@demo.ru', '$2b$10$DcpQOWOkWaEAAU97Lv20OuNgXgXdb5l7webmxCA3GfBdyx9qpCwym', 'Егор Админ', 'admin');

-- 4. Привязка ранее оформленных гостевых заказов R1 к зарегистрированному покупателю по почте
UPDATE orders o
SET user_id = u.id
FROM users u
WHERE o.user_id IS NULL
  AND lower(btrim(o.contact_email)) = u.email;

-- 5. Избранное и новый курьерский заказ R2
INSERT INTO favourites (user_id, product_id) VALUES
  (
    (SELECT id FROM users WHERE email = 'customer@demo.ru'),
    (SELECT id FROM products WHERE slug = 'stranger-knight')
  ),
  (
    (SELECT id FROM users WHERE email = 'customer@demo.ru'),
    (SELECT id FROM products WHERE slug = 'kitsune-mask')
  );

INSERT INTO orders (
  user_id,
  contact_email,
  customer_name,
  phone,
  delivery_method_code,
  delivery_address,
  delivery_rub,
  status,
  created_at
) VALUES (
  (SELECT id FROM users WHERE email = 'customer@demo.ru'),
  'customer@demo.ru',
  'Алексей Смирнов',
  '+7 912 000-11-22',
  'courier',
  'г. Пермь, ул. Ленина, д. 50, кв. 14',
  350,
  'printing',
  '2026-10-16 14:20:00+05'
);

INSERT INTO order_items (order_id, variant_id, quantity, unit_price_rub) VALUES (
  (SELECT MAX(id) FROM orders),
  (SELECT pv.id FROM product_variants pv JOIN products p ON p.id = pv.product_id
   WHERE p.slug = 'kitsune-mask' AND pv.scale_mm = 210 AND pv.is_primed = false),
  1,
  2200
);

COMMIT;
