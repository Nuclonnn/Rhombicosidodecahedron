-- Демонстрационные данные для релиза R1 (каталог и 3 гостевых заказа)

BEGIN;

INSERT INTO categories (slug, name, description) VALUES
  ('tabletop', 'Настольные игры', 'Герои, монстры и отряды в масштабе 32–50 мм для партий и полок.'),
  ('scifi', 'Видеоигры и sci-fi', 'Мехи, пилоты и техника с чёткими гранями и панельной расшивкой.'),
  ('terrain', 'Террейн и диорамы', 'Руины, арки и элементы стола из прочного PLA под игровую сетку.'),
  ('cosplay', 'Аниме и косплей', 'Маски, накладки и атрибутика со шлифовкой и грунтом под роспись.'),
  ('decor', 'Интерьерный декор', 'Геометрические формы, подставки и объекты для рабочего стола.');

INSERT INTO materials (code, name) VALUES
  ('resin_16k', 'Фотополимер 16K'),
  ('pla', 'PLA');

INSERT INTO products (category_id, material_id, slug, title, description, image_url, is_active) VALUES
  (
    (SELECT id FROM categories WHERE slug = 'tabletop'),
    (SELECT id FROM materials WHERE code = 'resin_16k'),
    'stranger-knight',
    'Рыцарь-странник',
    'Коллекционная миниатюра пешего рыцаря с детализированным плащом и щитом.',
    NULL,
    true
  ),
  (
    (SELECT id FROM categories WHERE slug = 'tabletop'),
    (SELECT id FROM materials WHERE code = 'resin_16k'),
    'forest-ranger',
    'Лесной следопыт',
    'Фигурка лучника на лесной подставке с проработанным снаряжением.',
    NULL,
    true
  ),
  (
    (SELECT id FROM categories WHERE slug = 'scifi'),
    (SELECT id FROM materials WHERE code = 'resin_16k'),
    'mecha-pilot',
    'Пилот разведмеха',
    'Персонаж в экзокостюме с резкими гранями брони и сменным визором.',
    NULL,
    true
  ),
  (
    (SELECT id FROM categories WHERE slug = 'terrain'),
    (SELECT id FROM materials WHERE code = 'pla'),
    'ruined-archway',
    'Разрушенная арка',
    'Модульный фрагмент каменной арки для настольных полей 28–32 мм.',
    NULL,
    true
  ),
  (
    (SELECT id FROM categories WHERE slug = 'cosplay'),
    (SELECT id FROM materials WHERE code = 'pla'),
    'kitsune-mask',
    'Маска кицунэ',
    'Лёгкая декоративная маска со шлифовкой швов под самостоятельную роспись.',
    NULL,
    true
  ),
  (
    (SELECT id FROM categories WHERE slug = 'decor'),
    (SELECT id FROM materials WHERE code = 'pla'),
    'rhombic-stand',
    'Подставка Ромбоикосододекаэдр',
    'Геометрическая настольная подставка для кистей, миниатюр или телефона.',
    NULL,
    true
  );

INSERT INTO product_variants (product_id, label, scale_mm, is_primed, price_rub, stock) VALUES
  ((SELECT id FROM products WHERE slug = 'stranger-knight'), '32 мм · чистая', 32, false, 790, 6),
  ((SELECT id FROM products WHERE slug = 'stranger-knight'), '32 мм · грунт Tamiya', 32, true, 990, 4),
  ((SELECT id FROM products WHERE slug = 'stranger-knight'), '50 мм · грунт Tamiya', 50, true, 1490, 1),

  ((SELECT id FROM products WHERE slug = 'forest-ranger'), '32 мм · чистая', 32, false, 750, 5),
  ((SELECT id FROM products WHERE slug = 'forest-ranger'), '32 мм · грунт Tamiya', 32, true, 950, 0),

  ((SELECT id FROM products WHERE slug = 'mecha-pilot'), '35 мм · чистая', 35, false, 890, 4),
  ((SELECT id FROM products WHERE slug = 'mecha-pilot'), '50 мм · грунт Tamiya', 50, true, 1590, 2),

  ((SELECT id FROM products WHERE slug = 'ruined-archway'), '120 мм · чистый PLA', 120, false, 1150, 5),
  ((SELECT id FROM products WHERE slug = 'ruined-archway'), '120 мм · грунт Tamiya', 120, true, 1450, 3),

  ((SELECT id FROM products WHERE slug = 'kitsune-mask'), '210 мм · чистый PLA', 210, false, 2200, 2),
  ((SELECT id FROM products WHERE slug = 'kitsune-mask'), '210 мм · шлифовка и грунт', 210, true, 2750, 1),

  ((SELECT id FROM products WHERE slug = 'rhombic-stand'), '110 мм · чистый PLA', 110, false, 950, 8),
  ((SELECT id FROM products WHERE slug = 'rhombic-stand'), '110 мм · грунт Tamiya', 110, true, 1200, 4);

-- Три гостевых заказа R1 (все на самовывоз)
INSERT INTO orders (contact_email, customer_name, phone, status, created_at) VALUES
  ('customer@demo.ru', 'Алексей Смирнов', '+7 912 000-11-22', 'issued', '2026-10-05 12:30:00+05'),
  ('customer@demo.ru', 'Алексей Смирнов', '+7 912 000-11-22', 'ready', '2026-10-12 16:15:00+05'),
  ('guest.perm@example.com', 'Мария Котова', '+7 908 111-22-33', 'received', '2026-10-14 10:00:00+05');

INSERT INTO order_items (order_id, variant_id, quantity, unit_price_rub) VALUES
  (
    1,
    (SELECT pv.id FROM product_variants pv JOIN products p ON p.id = pv.product_id
     WHERE p.slug = 'stranger-knight' AND pv.scale_mm = 32 AND pv.is_primed = true),
    1,
    990
  ),
  (
    1,
    (SELECT pv.id FROM product_variants pv JOIN products p ON p.id = pv.product_id
     WHERE p.slug = 'ruined-archway' AND pv.scale_mm = 120 AND pv.is_primed = false),
    1,
    1150
  ),
  (
    2,
    (SELECT pv.id FROM product_variants pv JOIN products p ON p.id = pv.product_id
     WHERE p.slug = 'mecha-pilot' AND pv.scale_mm = 50 AND pv.is_primed = true),
    1,
    1590
  ),
  (
    3,
    (SELECT pv.id FROM product_variants pv JOIN products p ON p.id = pv.product_id
     WHERE p.slug = 'rhombic-stand' AND pv.scale_mm = 110 AND pv.is_primed = false),
    2,
    950
  );

COMMIT;
