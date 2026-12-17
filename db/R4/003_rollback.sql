-- Откат релиза R4 к 6 базовым моделям R1–R3 (только если по новым моделям нет заказов)

BEGIN;

DO $$
DECLARE
  v_used INT;
  v_new_slugs TEXT[] := ARRAY[
    'geralt-of-rivia',
    'ultramarine-marine',
    'ancient-red-dragon',
    'hollow-knight',
    'doom-slayer',
    'master-chief',
    'malenia-blade',
    'dark-souls-bonfire',
    'barad-dur-tower',
    'minecraft-nether-portal',
    'death-star-trench',
    'mandalorian-helmet',
    'darth-vader-helmet',
    'guts-berserker',
    'pochita-chainsaw',
    'baby-groot-planter',
    'shrek-bust',
    'iron-man-holder'
  ];
BEGIN
  SELECT count(*) INTO v_used
  FROM order_items oi
  JOIN product_variants pv ON pv.id = oi.variant_id
  JOIN products p ON p.id = pv.product_id
  WHERE p.slug = ANY(v_new_slugs);

  IF v_used > 0 THEN
    RAISE EXCEPTION 'Невозможно откатить R4: найдено % позиций в заказах на новые модели', v_used;
  END IF;
END $$;

DELETE FROM product_variants
WHERE product_id IN (
  SELECT id FROM products WHERE slug IN (
    'geralt-of-rivia',
    'ultramarine-marine',
    'ancient-red-dragon',
    'hollow-knight',
    'doom-slayer',
    'master-chief',
    'malenia-blade',
    'dark-souls-bonfire',
    'barad-dur-tower',
    'minecraft-nether-portal',
    'death-star-trench',
    'mandalorian-helmet',
    'darth-vader-helmet',
    'guts-berserker',
    'pochita-chainsaw',
    'baby-groot-planter',
    'shrek-bust',
    'iron-man-holder'
  )
);

DELETE FROM products
WHERE slug IN (
  'geralt-of-rivia',
  'ultramarine-marine',
  'ancient-red-dragon',
  'hollow-knight',
  'doom-slayer',
  'master-chief',
  'malenia-blade',
  'dark-souls-bonfire',
  'barad-dur-tower',
  'minecraft-nether-portal',
  'death-star-trench',
  'mandalorian-helmet',
  'darth-vader-helmet',
  'guts-berserker',
  'pochita-chainsaw',
  'baby-groot-planter',
  'shrek-bust',
  'iron-man-holder'
);

UPDATE products
SET title = 'Рыцарь-странник',
    description = 'Коллекционная миниатюра пешего рыцаря с детализированным плащом и щитом.',
    image_url = NULL
WHERE slug = 'stranger-knight';

UPDATE products
SET title = 'Лесной следопыт',
    description = 'Фигурка лучника на лесной подставке с проработанным снаряжением.',
    image_url = NULL
WHERE slug = 'forest-ranger';

UPDATE products
SET title = 'Пилот разведмеха',
    description = 'Персонаж в экзокостюме с резкими гранями брони и сменным визором.',
    image_url = NULL
WHERE slug = 'mecha-pilot';

UPDATE products
SET title = 'Разрушенная арка',
    description = 'Модульный фрагмент каменной арки для настольных полей 28–32 мм.',
    image_url = NULL
WHERE slug = 'ruined-archway';

UPDATE products
SET title = 'Маска кицунэ',
    description = 'Лёгкая декоративная маска со шлифовкой швов под самостоятельную роспись.',
    image_url = NULL
WHERE slug = 'kitsune-mask';

UPDATE products
SET title = 'Подставка Ромбоикосододекаэдр',
    description = 'Геометрическая настольная подставка для кистей, миниатюр или телефона.',
    image_url = NULL
WHERE slug = 'rhombic-stand';

COMMIT;
