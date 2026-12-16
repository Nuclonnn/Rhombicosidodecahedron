-- Миграция R2 -> R3: кастомные заявки, отзывы и представление v_product_reviews

BEGIN;

CREATE TABLE custom_requests (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id BIGINT REFERENCES users(id) ON DELETE RESTRICT,
  contact_email TEXT NOT NULL CONSTRAINT custom_requests_email_valid CHECK (
    btrim(contact_email) <> '' AND position('@' IN contact_email) > 1
  ),
  work_type TEXT NOT NULL CONSTRAINT custom_requests_work_type_valid CHECK (
    work_type IN ('print', 'model')
  ),
  description TEXT NOT NULL CONSTRAINT custom_requests_description_not_blank CHECK (btrim(description) <> ''),
  file_url TEXT CONSTRAINT custom_requests_file_url_not_blank CHECK (file_url IS NULL OR btrim(file_url) <> ''),
  external_link TEXT CONSTRAINT custom_requests_external_link_not_blank CHECK (
    external_link IS NULL OR btrim(external_link) <> ''
  ),
  status TEXT NOT NULL DEFAULT 'new' CONSTRAINT custom_requests_status_valid CHECK (
    status IN ('new', 'quoted', 'in_progress', 'done')
  ),
  quoted_price_rub INTEGER CONSTRAINT custom_requests_price_positive CHECK (
    quoted_price_rub IS NULL OR quoted_price_rub > 0
  ),
  staff_note TEXT CONSTRAINT custom_requests_staff_note_not_blank CHECK (
    staff_note IS NULL OR btrim(staff_note) <> ''
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT custom_requests_source_required CHECK (
    file_url IS NOT NULL OR external_link IS NOT NULL
  ),
  CONSTRAINT custom_requests_price_required_after_quote CHECK (
    status = 'new' OR quoted_price_rub IS NOT NULL
  )
);

CREATE TABLE reviews (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  rating INTEGER NOT NULL CONSTRAINT reviews_rating_range CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL CONSTRAINT reviews_comment_not_blank CHECK (btrim(comment) <> ''),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT reviews_unique_user_product UNIQUE (product_id, user_id)
);

CREATE INDEX idx_custom_requests_user ON custom_requests (user_id) WHERE user_id IS NOT NULL;
CREATE INDEX idx_custom_requests_email ON custom_requests (lower(contact_email));
CREATE INDEX idx_reviews_product_created ON reviews (product_id, created_at DESC);

CREATE OR REPLACE VIEW v_product_reviews AS
SELECT
  r.id,
  r.product_id,
  r.user_id,
  u.name AS author_name,
  r.rating,
  r.comment,
  r.created_at,
  EXISTS (
    SELECT 1
    FROM orders o
    JOIN order_items oi ON oi.order_id = o.id
    JOIN product_variants pv ON pv.id = oi.variant_id
    WHERE o.user_id = r.user_id
      AND pv.product_id = r.product_id
      AND o.status = 'issued'
  ) AS verified_purchase
FROM reviews r
JOIN users u ON u.id = r.user_id;

-- Демонстрационные заявки R3 (оцененная заявка покупателя и новая заявка гостя)
INSERT INTO custom_requests (
  user_id,
  contact_email,
  work_type,
  description,
  file_url,
  external_link,
  status,
  quoted_price_rub,
  staff_note
) VALUES
  (
    (SELECT id FROM users WHERE email = 'customer@demo.ru'),
    'customer@demo.ru',
    'print',
    'Печать фигурки паладина 45 мм в сером грунте Tamiya, файл готов без поддержек.',
    NULL,
    'https://example.com/files/paladin-45mm.stl',
    'quoted',
    1350,
    'Модель проверена, печать займёт 2 дня. Цена указана с грунтом.'
  ),
  (
    NULL,
    'guest.cosplay@example.com',
    'model',
    'Нужна доработка и печать наплечника под косплей, референс и заготовка по ссылке.',
    NULL,
    'https://example.com/files/pauldron-draft.zip',
    'new',
    NULL,
    NULL
  );

-- Демонстрационные отзывы R3:
-- 1) customer@demo.ru покупал stranger-knight (в выданном заказе №1 из R1, status = 'issued') -> verified_purchase = true
-- 2) customer@demo.ru НЕ покупал forest-ranger -> verified_purchase = false
INSERT INTO reviews (product_id, user_id, rating, comment) VALUES
  (
    (SELECT id FROM products WHERE slug = 'stranger-knight'),
    (SELECT id FROM users WHERE email = 'customer@demo.ru'),
    5,
    'Очень чёткие складки плаща и чистые стыки, серый грунт лёг ровно без наплывов.'
  ),
  (
    (SELECT id FROM products WHERE slug = 'forest-ranger'),
    (SELECT id FROM users WHERE email = 'customer@demo.ru'),
    4,
    'Видел эту миниатюру на витрине в мастерской — детализация отличная, планирую взять в 32 мм.'
  );

COMMIT;
