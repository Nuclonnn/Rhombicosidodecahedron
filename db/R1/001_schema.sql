-- Релиз R1: каталог моделей и базовый заказ на самовывоз для гостей (PostgreSQL)

BEGIN;

CREATE TABLE categories (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE CONSTRAINT categories_slug_not_blank CHECK (btrim(slug) <> ''),
  name TEXT NOT NULL UNIQUE CONSTRAINT categories_name_not_blank CHECK (btrim(name) <> ''),
  description TEXT NOT NULL CONSTRAINT categories_description_not_blank CHECK (btrim(description) <> '')
);

CREATE TABLE materials (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code TEXT NOT NULL UNIQUE CONSTRAINT materials_code_not_blank CHECK (btrim(code) <> ''),
  name TEXT NOT NULL UNIQUE CONSTRAINT materials_name_not_blank CHECK (btrim(name) <> '')
);

CREATE TABLE products (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category_id BIGINT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  material_id BIGINT NOT NULL REFERENCES materials(id) ON DELETE RESTRICT,
  slug TEXT NOT NULL UNIQUE CONSTRAINT products_slug_not_blank CHECK (btrim(slug) <> ''),
  title TEXT NOT NULL CONSTRAINT products_title_not_blank CHECK (btrim(title) <> ''),
  description TEXT NOT NULL CONSTRAINT products_description_not_blank CHECK (btrim(description) <> ''),
  image_url TEXT CONSTRAINT products_image_url_not_blank CHECK (image_url IS NULL OR btrim(image_url) <> ''),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE product_variants (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  label TEXT NOT NULL CONSTRAINT product_variants_label_not_blank CHECK (btrim(label) <> ''),
  scale_mm INTEGER NOT NULL CONSTRAINT product_variants_scale_positive CHECK (scale_mm > 0),
  is_primed BOOLEAN NOT NULL DEFAULT false,
  price_rub INTEGER NOT NULL CONSTRAINT product_variants_price_positive CHECK (price_rub > 0),
  stock INTEGER NOT NULL CONSTRAINT product_variants_stock_non_negative CHECK (stock >= 0),
  CONSTRAINT product_variants_unique_spec UNIQUE (product_id, scale_mm, is_primed)
);

CREATE TABLE orders (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  contact_email TEXT NOT NULL CONSTRAINT orders_contact_email_valid CHECK (
    btrim(contact_email) <> '' AND position('@' IN contact_email) > 1
  ),
  customer_name TEXT NOT NULL CONSTRAINT orders_customer_name_not_blank CHECK (btrim(customer_name) <> ''),
  phone TEXT NOT NULL CONSTRAINT orders_phone_not_blank CHECK (btrim(phone) <> ''),
  status TEXT NOT NULL DEFAULT 'received' CONSTRAINT orders_status_valid CHECK (
    status IN ('received', 'printing', 'ready', 'issued')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE order_items (
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  variant_id BIGINT NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL CONSTRAINT order_items_quantity_positive CHECK (quantity > 0),
  unit_price_rub INTEGER NOT NULL CONSTRAINT order_items_price_positive CHECK (unit_price_rub > 0),
  PRIMARY KEY (order_id, variant_id)
);

CREATE INDEX idx_products_category_active ON products (category_id) WHERE is_active;
CREATE INDEX idx_products_material_active ON products (material_id) WHERE is_active;
CREATE INDEX idx_product_variants_product ON product_variants (product_id);
CREATE INDEX idx_orders_contact_email ON orders (lower(contact_email));
CREATE INDEX idx_orders_status_created ON orders (status, created_at DESC);

COMMIT;
