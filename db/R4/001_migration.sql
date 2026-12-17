-- Релиз R4: расширение каталога до 24 моделей и подключение фотографий
-- Идемпотентный скрипт поверх заполненной базы R3 (сохраняет 6 базовых slug и всю историю заказов).

BEGIN;

-- 1. Обновляем названия, описания и фото для 6 базовых моделей (slug и варианты не трогаем)
UPDATE products
SET
  title = 'Арториас, Путник Бездны',
  description = 'Детализированная миниатюра рыцаря с двуручным мечом на плече и развевающимся плащом на каменной подставке.',
  image_url = '/assets/products/stranger-knight.jpg'
WHERE slug = 'stranger-knight';

UPDATE products
SET
  title = 'Леголас, лучник Лихолесья',
  description = 'Эльфийский лучник с резным длинным луком и колчаном на лесной скальной подставке под роспись.',
  image_url = '/assets/products/forest-ranger.jpg'
WHERE slug = 'forest-ranger';

UPDATE products
SET
  title = 'Пилот Джек Купер',
  description = 'Пилот разведмеха в шлеме с T-образным визором, с прыжковым ранцем, тактическим шарфом и карабином.',
  image_url = '/assets/products/mecha-pilot.jpg'
WHERE slug = 'mecha-pilot';

UPDATE products
SET
  title = 'Руины Осгилиата',
  description = 'Разрушенная готическая каменная арка с резным окном и обломками колонн для настольных полей 28–32 мм.',
  image_url = '/assets/products/ruined-archway.jpg'
WHERE slug = 'ruined-archway';

UPDATE products
SET
  title = 'Маска лисы Тандзиро',
  description = 'Декоративная косплей-маска лисы с рельефом солнечных лучей, со шлифовкой швов под самостоятельную роспись.',
  image_url = '/assets/products/kitsune-mask.jpg'
WHERE slug = 'kitsune-mask';

UPDATE products
SET
  title = 'Подставка «Ромбоикосододекаэдр»',
  description = 'Фирменный геометрический органайзер мастерской для кистей, миниатюр или мелких инструментов.',
  image_url = '/assets/products/rhombic-stand.jpg'
WHERE slug = 'rhombic-stand';

-- 2. Добавляем 18 новых моделей каталога (итого 24 активные позиции)
INSERT INTO products (category_id, material_id, slug, title, description, image_url, is_active) VALUES
  (
    (SELECT id FROM categories WHERE slug = 'tabletop'),
    (SELECT id FROM materials WHERE code = 'resin_16k'),
    'geralt-of-rivia',
    'Геральт из Ривии',
    'Коллекционная фигурка ведьмака с двумя мечами за спиной, медальоном волка и кожаной бронёй на брусчатке.',
    '/assets/products/geralt-of-rivia.jpg',
    true
  ),
  (
    (SELECT id FROM categories WHERE slug = 'tabletop'),
    (SELECT id FROM materials WHERE code = 'resin_16k'),
    'ultramarine-marine',
    'Космодесантник Ультрамаринов',
    'Миниатюра десантника в тяжёлой силовой броне с болтером и аквилой на подставке из городских руин.',
    '/assets/products/ultramarine-marine.jpg',
    true
  ),
  (
    (SELECT id FROM categories WHERE slug = 'tabletop'),
    (SELECT id FROM materials WHERE code = 'resin_16k'),
    'ancient-red-dragon',
    'Древний красный дракон',
    'Крупный босс для настольных кампаний: расправленные крылья, рогатая голова и скальная подставка.',
    '/assets/products/ancient-red-dragon.jpg',
    true
  ),
  (
    (SELECT id FROM categories WHERE slug = 'scifi'),
    (SELECT id FROM materials WHERE code = 'resin_16k'),
    'hollow-knight',
    'Полый Рыцарь',
    'Стилизованная фигурка рыцаря с рогатой маской, плащом и старым гвоздём на каменной подставке с гусеницей.',
    '/assets/products/hollow-knight.jpg',
    true
  ),
  (
    (SELECT id FROM categories WHERE slug = 'scifi'),
    (SELECT id FROM materials WHERE code = 'resin_16k'),
    'doom-slayer',
    'Думгай (Doom Slayer)',
    'Массивная коллекционная фигурка в преторианской броне с чёткими гранями на подставке из вулканической породы.',
    '/assets/products/doom-slayer.jpg',
    true
  ),
  (
    (SELECT id FROM categories WHERE slug = 'scifi'),
    (SELECT id FROM materials WHERE code = 'resin_16k'),
    'master-chief',
    'Мастер Чиф',
    'Фигурка спартанца в модульной силовой броне и шлеме с визором на шестиугольной металлической базе.',
    '/assets/products/master-chief.jpg',
    true
  ),
  (
    (SELECT id FROM categories WHERE slug = 'scifi'),
    (SELECT id FROM materials WHERE code = 'resin_16k'),
    'malenia-blade',
    'Маления, Клинок Микеллы',
    'Высокая коллекционная статуэтка в крылатом шлеме с протезом руки, длинным клинком и развевающимся плащом.',
    '/assets/products/malenia-blade.jpg',
    true
  ),
  (
    (SELECT id FROM categories WHERE slug = 'terrain'),
    (SELECT id FROM materials WHERE code = 'resin_16k'),
    'dark-souls-bonfire',
    'Костёр с витым мечом',
    'Детализированная мини-диорама костра со спиральным мечом, языками пламени и каменной кладкой по кругу.',
    '/assets/products/dark-souls-bonfire.jpg',
    true
  ),
  (
    (SELECT id FROM categories WHERE slug = 'terrain'),
    (SELECT id FROM materials WHERE code = 'pla'),
    'barad-dur-tower',
    'Башня Барад-Дур и Око Саурона',
    'Готическая башня-диорама со шпилями, рогатой вершиной и рельефом Ока на скалистом основании.',
    '/assets/products/barad-dur-tower.jpg',
    true
  ),
  (
    (SELECT id FROM categories WHERE slug = 'terrain'),
    (SELECT id FROM materials WHERE code = 'pla'),
    'minecraft-nether-portal',
    'Портал в Незер',
    'Воксельная подставка-диорама в виде рамки портала со ступенями, факелами и блочным рельефом.',
    '/assets/products/minecraft-nether-portal.jpg',
    true
  ),
  (
    (SELECT id FROM categories WHERE slug = 'terrain'),
    (SELECT id FROM materials WHERE code = 'pla'),
    'death-star-trench',
    'Траншея Звезды Смерти с X-Wing',
    'Прямоугольная sci-fi диорама с панельными стенами станции и мини-истребителем на тонкой опоре.',
    '/assets/products/death-star-trench.jpg',
    true
  ),
  (
    (SELECT id FROM categories WHERE slug = 'cosplay'),
    (SELECT id FROM materials WHERE code = 'pla'),
    'mandalorian-helmet',
    'Шлем Мандалорца',
    'Шлем с глубоким T-образным вырезом визора и гладким куполом. Доступен для полки и в полном размере.',
    '/assets/products/mandalorian-helmet.jpg',
    true
  ),
  (
    (SELECT id FROM categories WHERE slug = 'cosplay'),
    (SELECT id FROM materials WHERE code = 'pla'),
    'darth-vader-helmet',
    'Шлем Дарта Вейдера',
    'Коллекционный шлем-бюст с отшлифованным куполом и рельефной решёткой дыхания под самостоятельную роспись.',
    '/assets/products/darth-vader-helmet.jpg',
    true
  ),
  (
    (SELECT id FROM categories WHERE slug = 'cosplay'),
    (SELECT id FROM materials WHERE code = 'resin_16k'),
    'guts-berserker',
    'Гатс в доспехе Берсерка',
    'Динамичная статуэтка в доспехе зверя с огромным мечом за спиной и рваным плащом на скальном основании.',
    '/assets/products/guts-berserker.jpg',
    true
  ),
  (
    (SELECT id FROM categories WHERE slug = 'cosplay'),
    (SELECT id FROM materials WHERE code = 'resin_16k'),
    'pochita-chainsaw',
    'Почита',
    'Компактная настольная фигурка щенка-бензопилы с рукоятью на спине и хвостом-кольцом под акрил.',
    '/assets/products/pochita-chainsaw.jpg',
    true
  ),
  (
    (SELECT id FROM categories WHERE slug = 'decor'),
    (SELECT id FROM materials WHERE code = 'pla'),
    'baby-groot-planter',
    'Кашпо «Малыш Грут»',
    'Декоративное кашпо-подставка для суккулентов или канцелярии с рельефной текстурой древесной коры.',
    '/assets/products/baby-groot-planter.jpg',
    true
  ),
  (
    (SELECT id FROM categories WHERE slug = 'decor'),
    (SELECT id FROM materials WHERE code = 'pla'),
    'shrek-bust',
    'Античный бюст Шрека',
    'Ироничный классический бюст в тоге на ступенчатом постаменте — эффектный декор для рабочего стола или полки.',
    '/assets/products/shrek-bust.jpg',
    true
  ),
  (
    (SELECT id FROM categories WHERE slug = 'decor'),
    (SELECT id FROM materials WHERE code = 'pla'),
    'iron-man-holder',
    'Держатель геймпада «Шлем Железного человека»',
    'Настольная подставка под контроллер со скульптурным шлемом на скошенном постаменте.',
    '/assets/products/iron-man-holder.jpg',
    true
  )
ON CONFLICT (slug) DO UPDATE SET
  category_id = EXCLUDED.category_id,
  material_id = EXCLUDED.material_id,
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  image_url = EXCLUDED.image_url,
  is_active = true;

-- 3. Комплектации для 18 новых моделей
INSERT INTO product_variants (product_id, label, scale_mm, is_primed, price_rub, stock) VALUES
  ((SELECT id FROM products WHERE slug = 'geralt-of-rivia'), '32 мм · чистая', 32, false, 850, 7),
  ((SELECT id FROM products WHERE slug = 'geralt-of-rivia'), '32 мм · грунт Tamiya', 32, true, 1050, 5),
  ((SELECT id FROM products WHERE slug = 'geralt-of-rivia'), '75 мм · грунт Tamiya', 75, true, 2290, 3),

  ((SELECT id FROM products WHERE slug = 'ultramarine-marine'), '32 мм · чистая', 32, false, 790, 9),
  ((SELECT id FROM products WHERE slug = 'ultramarine-marine'), '32 мм · грунт Tamiya', 32, true, 990, 6),
  ((SELECT id FROM products WHERE slug = 'ultramarine-marine'), '50 мм · грунт Tamiya', 50, true, 1490, 2),

  ((SELECT id FROM products WHERE slug = 'ancient-red-dragon'), '120 мм · чистая', 120, false, 2950, 3),
  ((SELECT id FROM products WHERE slug = 'ancient-red-dragon'), '120 мм · грунт Tamiya', 120, true, 3450, 2),
  ((SELECT id FROM products WHERE slug = 'ancient-red-dragon'), '180 мм · грунт Tamiya', 180, true, 4990, 1),

  ((SELECT id FROM products WHERE slug = 'hollow-knight'), '45 мм · чистая', 45, false, 690, 10),
  ((SELECT id FROM products WHERE slug = 'hollow-knight'), '45 мм · грунт Tamiya', 45, true, 890, 7),
  ((SELECT id FROM products WHERE slug = 'hollow-knight'), '75 мм · грунт Tamiya', 75, true, 1590, 4),

  ((SELECT id FROM products WHERE slug = 'doom-slayer'), '50 мм · чистая', 50, false, 1190, 5),
  ((SELECT id FROM products WHERE slug = 'doom-slayer'), '50 мм · грунт Tamiya', 50, true, 1450, 4),
  ((SELECT id FROM products WHERE slug = 'doom-slayer'), '100 мм · грунт Tamiya', 100, true, 2890, 2),

  ((SELECT id FROM products WHERE slug = 'master-chief'), '50 мм · чистая', 50, false, 1150, 6),
  ((SELECT id FROM products WHERE slug = 'master-chief'), '50 мм · грунт Tamiya', 50, true, 1390, 3),
  ((SELECT id FROM products WHERE slug = 'master-chief'), '100 мм · грунт Tamiya', 100, true, 2790, 2),

  ((SELECT id FROM products WHERE slug = 'malenia-blade'), '75 мм · чистая', 75, false, 2190, 4),
  ((SELECT id FROM products WHERE slug = 'malenia-blade'), '75 мм · грунт Tamiya', 75, true, 2590, 3),
  ((SELECT id FROM products WHERE slug = 'malenia-blade'), '120 мм · грунт Tamiya', 120, true, 3990, 1),

  ((SELECT id FROM products WHERE slug = 'dark-souls-bonfire'), '90 мм · чистая', 90, false, 1290, 6),
  ((SELECT id FROM products WHERE slug = 'dark-souls-bonfire'), '90 мм · грунт Tamiya', 90, true, 1590, 4),
  ((SELECT id FROM products WHERE slug = 'dark-souls-bonfire'), '150 мм · грунт Tamiya', 150, true, 2790, 2),

  ((SELECT id FROM products WHERE slug = 'barad-dur-tower'), '180 мм · чистый PLA', 180, false, 1890, 4),
  ((SELECT id FROM products WHERE slug = 'barad-dur-tower'), '180 мм · грунт Tamiya', 180, true, 2290, 3),
  ((SELECT id FROM products WHERE slug = 'barad-dur-tower'), '260 мм · грунт Tamiya', 260, true, 3490, 1),

  ((SELECT id FROM products WHERE slug = 'minecraft-nether-portal'), '140 мм · чистый PLA', 140, false, 990, 8),
  ((SELECT id FROM products WHERE slug = 'minecraft-nether-portal'), '140 мм · грунт Tamiya', 140, true, 1290, 5),

  ((SELECT id FROM products WHERE slug = 'death-star-trench'), '160 мм · чистый PLA', 160, false, 1590, 5),
  ((SELECT id FROM products WHERE slug = 'death-star-trench'), '160 мм · грунт Tamiya', 160, true, 1950, 3),

  ((SELECT id FROM products WHERE slug = 'mandalorian-helmet'), '150 мм · чистый PLA', 150, false, 1990, 4),
  ((SELECT id FROM products WHERE slug = 'mandalorian-helmet'), '150 мм · шлифовка и грунт', 150, true, 2490, 2),
  ((SELECT id FROM products WHERE slug = 'mandalorian-helmet'), '260 мм · шлифовка и грунт', 260, true, 5490, 1),

  ((SELECT id FROM products WHERE slug = 'darth-vader-helmet'), '140 мм · чистый PLA', 140, false, 1890, 4),
  ((SELECT id FROM products WHERE slug = 'darth-vader-helmet'), '250 мм · шлифовка и грунт', 250, true, 5290, 1),

  ((SELECT id FROM products WHERE slug = 'guts-berserker'), '75 мм · чистая', 75, false, 2390, 4),
  ((SELECT id FROM products WHERE slug = 'guts-berserker'), '75 мм · грунт Tamiya', 75, true, 2790, 3),
  ((SELECT id FROM products WHERE slug = 'guts-berserker'), '130 мм · грунт Tamiya', 130, true, 4490, 1),

  ((SELECT id FROM products WHERE slug = 'pochita-chainsaw'), '60 мм · чистая', 60, false, 790, 12),
  ((SELECT id FROM products WHERE slug = 'pochita-chainsaw'), '60 мм · грунт Tamiya', 60, true, 990, 8),
  ((SELECT id FROM products WHERE slug = 'pochita-chainsaw'), '100 мм · грунт Tamiya', 100, true, 1790, 4),

  ((SELECT id FROM products WHERE slug = 'baby-groot-planter'), '120 мм · чистый PLA', 120, false, 1190, 7),
  ((SELECT id FROM products WHERE slug = 'baby-groot-planter'), '170 мм · грунт Tamiya', 170, true, 1890, 3),

  ((SELECT id FROM products WHERE slug = 'shrek-bust'), '150 мм · чистый PLA', 150, false, 1390, 6),
  ((SELECT id FROM products WHERE slug = 'shrek-bust'), '210 мм · грунт Tamiya', 210, true, 2190, 2),

  ((SELECT id FROM products WHERE slug = 'iron-man-holder'), '190 мм · чистый PLA', 190, false, 1790, 4),
  ((SELECT id FROM products WHERE slug = 'iron-man-holder'), '190 мм · шлифовка и грунт', 190, true, 2290, 2)
ON CONFLICT (product_id, scale_mm, is_primed) DO NOTHING;

COMMIT;
