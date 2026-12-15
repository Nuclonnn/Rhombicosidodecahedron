-- Проверки релиза R3: v_product_reviews, ограничения custom_requests/reviews и регрессия R1/R2

-- 1. Вывод представления v_product_reviews с вычисляемым флагом verified_purchase
SELECT
  p.slug,
  v.author_name,
  v.rating,
  v.verified_purchase,
  v.comment
FROM v_product_reviews v
JOIN products p ON p.id = v.product_id
ORDER BY v.id;

-- 2. Позитивная проверка расчёта verified_purchase
DO $$
DECLARE
  v_knight_verified BOOLEAN;
  v_ranger_verified BOOLEAN;
BEGIN
  SELECT v.verified_purchase INTO v_knight_verified
  FROM v_product_reviews v
  JOIN products p ON p.id = v.product_id
  WHERE p.slug = 'stranger-knight';

  SELECT v.verified_purchase INTO v_ranger_verified
  FROM v_product_reviews v
  JOIN products p ON p.id = v.product_id
  WHERE p.slug = 'forest-ranger';

  IF v_knight_verified IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Ожидалось verified_purchase = true для stranger-knight';
  END IF;

  IF v_ranger_verified IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Ожидалось verified_purchase = false для forest-ranger';
  END IF;

  RAISE NOTICE 'OK [R3]: v_product_reviews корректно отличает подтверждённую покупку (true) от неподтверждённой (false)';
END $$;

-- 3. Негативные проверки всех ошибкоопасных ограничений R3
DO $$
DECLARE
  v_customer_id BIGINT := (SELECT id FROM users WHERE email = 'customer@demo.ru');
  v_knight_id BIGINT := (SELECT id FROM products WHERE slug = 'stranger-knight');
  v_decor_id BIGINT := (SELECT id FROM products WHERE slug = 'rhombic-stand');
BEGIN
  -- 3.1 Заявка без файла и без ссылки
  BEGIN
    INSERT INTO custom_requests (contact_email, work_type, description, file_url, external_link)
    VALUES ('test@example.com', 'print', 'Хочу фигурку', NULL, NULL);
    RAISE EXCEPTION 'Ожидался отказ CHECK для заявки без файла и ссылки';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'OK [R3]: заявка без file_url и external_link отклонена';
  END;

  -- 3.2 Пустая строка в file_url
  BEGIN
    INSERT INTO custom_requests (contact_email, work_type, description, file_url, external_link)
    VALUES ('test@example.com', 'print', 'Хочу фигурку', '   ', NULL);
    RAISE EXCEPTION 'Ожидался отказ CHECK для пробельного file_url';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'OK [R3]: пробельная строка в file_url отклонена';
  END;

  -- 3.3 Перевод в quoted или done без цены и цена 0
  BEGIN
    INSERT INTO custom_requests (contact_email, work_type, description, external_link, status, quoted_price_rub)
    VALUES ('test@example.com', 'print', 'Описание', 'https://example.com/a.stl', 'quoted', NULL);
    RAISE EXCEPTION 'Ожидался отказ CHECK для статуса quoted без цены';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'OK [R3]: статус quoted без quoted_price_rub отклонён';
  END;

  BEGIN
    INSERT INTO custom_requests (contact_email, work_type, description, external_link, status, quoted_price_rub)
    VALUES ('test@example.com', 'model', 'Описание', 'https://example.com/a.stl', 'done', 0);
    RAISE EXCEPTION 'Ожидался отказ CHECK для нулевой цены заявки';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'OK [R3]: нулевая quoted_price_rub отклонена';
  END;

  -- 3.4 Неверный work_type
  BEGIN
    INSERT INTO custom_requests (contact_email, work_type, description, external_link)
    VALUES ('test@example.com', 'paint', 'Покрасьте фигурку', 'https://example.com/a.stl');
    RAISE EXCEPTION 'Ожидался отказ CHECK для недопустимого work_type';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'OK [R3]: недопустимый work_type отклонён';
  END;

  -- 3.5 Отзывы: рейтинг 0 и 6, пустой комментарий, дубль (product_id, user_id), несуществующий товар
  BEGIN
    INSERT INTO reviews (product_id, user_id, rating, comment)
    VALUES (v_decor_id, v_customer_id, 0, 'Плохо');
    RAISE EXCEPTION 'Ожидался отказ CHECK для rating = 0';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'OK [R3]: rating = 0 отклонён';
  END;

  BEGIN
    INSERT INTO reviews (product_id, user_id, rating, comment)
    VALUES (v_decor_id, v_customer_id, 6, 'Слишком хорошо');
    RAISE EXCEPTION 'Ожидался отказ CHECK для rating = 6';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'OK [R3]: rating = 6 отклонён';
  END;

  BEGIN
    INSERT INTO reviews (product_id, user_id, rating, comment)
    VALUES (v_decor_id, v_customer_id, 5, '   ');
    RAISE EXCEPTION 'Ожидался отказ CHECK для пробельного комментария';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'OK [R3]: пробельный комментарий отклонён';
  END;

  BEGIN
    INSERT INTO reviews (product_id, user_id, rating, comment)
    VALUES (v_knight_id, v_customer_id, 5, 'Второй отзыв на ту же модель');
    RAISE EXCEPTION 'Ожидался отказ UNIQUE для повторного отзыва';
  EXCEPTION WHEN unique_violation THEN
    RAISE NOTICE 'OK [R3]: повторный отзыв того же пользователя на ту же модель отклонён';
  END;

  BEGIN
    INSERT INTO reviews (product_id, user_id, rating, comment)
    VALUES (999999, v_customer_id, 5, 'Отзыв на несуществующую модель');
    RAISE EXCEPTION 'Ожидался отказ FK для несуществующего товара';
  EXCEPTION WHEN foreign_key_violation THEN
    RAISE NOTICE 'OK [R3]: отзыв на несуществующий product_id отклонён по FK';
  END;
END $$;

-- 4. Регрессионная проверка правил R1 и R2 после перехода на R3
DO $$
BEGIN
  IF (SELECT COUNT(*) FROM orders) <> 4 THEN
    RAISE EXCEPTION 'Ожидалось 4 заказа (3 из R1 + 1 курьерский из R2)';
  END IF;

  BEGIN
    INSERT INTO orders (contact_email, customer_name, phone, delivery_method_code, delivery_address, delivery_rub)
    VALUES ('regress@example.com', 'Проверка', '+7 900 000-00-00', 'courier', NULL, 350);
    RAISE EXCEPTION 'Регрессия R2: курьер без адреса прошёл после R3';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'OK [R3 регрессия]: правило R2 (курьер без адреса) по-прежнему работает';
  END;

  BEGIN
    UPDATE product_variants SET stock = -1 WHERE id = 1;
    RAISE EXCEPTION 'Регрессия R1: отрицательный остаток прошёл после R3';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'OK [R3 регрессия]: правило R1 (stock >= 0) по-прежнему работает';
  END;
END $$;
