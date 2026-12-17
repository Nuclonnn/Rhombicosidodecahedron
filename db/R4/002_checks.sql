-- Проверки релиза R4 (каталог из 24 моделей и сохранность истории R1–R3)

SELECT c.slug AS category, count(p.id) AS active_products
FROM categories c
LEFT JOIN products p ON p.category_id = c.id AND p.is_active
GROUP BY c.slug
ORDER BY c.slug;

DO $$
DECLARE
  v_total INT;
  v_missing_img INT;
  v_low_variants INT;
  v_min_cat INT;
  v_verified BOOLEAN;
  v_orders INT;
BEGIN
  SELECT count(*) INTO v_total FROM products WHERE is_active;
  IF v_total < 24 THEN
    RAISE EXCEPTION 'Ожидалось минимум 24 активные модели, получено %', v_total;
  END IF;
  RAISE NOTICE 'OK [R4]: активных моделей в каталоге = %', v_total;

  SELECT count(*) INTO v_missing_img
  FROM products
  WHERE is_active AND (image_url IS NULL OR btrim(image_url) = '');
  IF v_missing_img > 0 THEN
    RAISE EXCEPTION 'Найдено % активных моделей без image_url', v_missing_img;
  END IF;
  RAISE NOTICE 'OK [R4]: у всех активных моделей заполнен image_url';

  SELECT count(*) INTO v_low_variants
  FROM (
    SELECT p.id
    FROM products p
    LEFT JOIN product_variants pv ON pv.product_id = p.id
    WHERE p.is_active
    GROUP BY p.id
    HAVING count(pv.id) < 2
  ) sub;
  IF v_low_variants > 0 THEN
    RAISE EXCEPTION 'Найдено % моделей с менее чем 2 комплектациями', v_low_variants;
  END IF;
  RAISE NOTICE 'OK [R4]: у каждой модели минимум 2 комплектации';

  SELECT min(cnt) INTO v_min_cat
  FROM (
    SELECT count(p.id) AS cnt
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id AND p.is_active
    GROUP BY c.id
  ) sub;
  IF v_min_cat < 4 THEN
    RAISE EXCEPTION 'В одной из категорий меньше 4 моделей (минимум = %)', v_min_cat;
  END IF;
  RAISE NOTICE 'OK [R4]: в каждой из 5 категорий не менее 4 моделей';

  -- Регрессия R1–R3: заказы и представление v_product_reviews
  SELECT count(*) INTO v_orders FROM orders;
  IF v_orders < 4 THEN
    RAISE EXCEPTION 'Ожидалось минимум 4 демо-заказа, получено %', v_orders;
  END IF;

  SELECT r.verified_purchase INTO v_verified
  FROM v_product_reviews r
  JOIN products p ON p.id = r.product_id
  WHERE p.slug = 'stranger-knight'
  LIMIT 1;
  IF v_verified IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Ожидалось verified_purchase = true для stranger-knight после R4';
  END IF;
  RAISE NOTICE 'OK [R4 регрессия]: заказы и v_product_reviews сохранены';
END $$;
