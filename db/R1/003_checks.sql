-- Проверки ограничений и транзакции релиза R1

-- 1. Вычисляемая сумма существующих заказов R1 (без хранимого total_rub)
SELECT
  o.id AS order_id,
  o.contact_email,
  o.status,
  SUM(oi.quantity * oi.unit_price_rub) AS computed_total_rub
FROM orders o
JOIN order_items oi ON oi.order_id = o.id
GROUP BY o.id, o.contact_email, o.status
ORDER BY o.id;

-- 2. Негативные проверки всех ошибкоопасных ограничений R1
DO $$
DECLARE
  v_cat_id BIGINT := (SELECT id FROM categories WHERE slug = 'tabletop');
  v_mat_id BIGINT := (SELECT id FROM materials WHERE code = 'resin_16k');
  v_knight_id BIGINT := (SELECT id FROM products WHERE slug = 'stranger-knight');
  v_used_variant_id BIGINT := (SELECT variant_id FROM order_items WHERE order_id = 1 ORDER BY variant_id LIMIT 1);
BEGIN
  -- 2.1 NOT NULL: пустой title у товара
  BEGIN
    INSERT INTO products (category_id, material_id, slug, title, description)
    VALUES (v_cat_id, v_mat_id, 'null-title', NULL, 'Описание');
    RAISE EXCEPTION 'Ожидался отказ NOT NULL для products.title';
  EXCEPTION WHEN not_null_violation THEN
    RAISE NOTICE 'OK [R1]: NOT NULL для products.title сработал';
  END;

  -- 2.2 Пустая/пробельная строка в обязательном тексте и image_url = ''
  BEGIN
    INSERT INTO categories (slug, name, description)
    VALUES ('blank-cat', '   ', 'Описание');
    RAISE EXCEPTION 'Ожидался отказ CHECK для пробельного categories.name';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'OK [R1]: пробельная строка в categories.name отклонена';
  END;

  BEGIN
    INSERT INTO products (category_id, material_id, slug, title, description, image_url)
    VALUES (v_cat_id, v_mat_id, 'empty-img', 'Тест', 'Описание', '');
    RAISE EXCEPTION 'Ожидался отказ CHECK для пустой строки image_url';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'OK [R1]: пустая строка в products.image_url отклонена (разрешён только NULL или непустой путь)';
  END;

  -- 2.3 FOREIGN KEY: несуществующая категория
  BEGIN
    INSERT INTO products (category_id, material_id, slug, title, description)
    VALUES (999999, v_mat_id, 'bad-fk', 'Тест', 'Описание');
    RAISE EXCEPTION 'Ожидался отказ FOREIGN KEY для несуществующей категории';
  EXCEPTION WHEN foreign_key_violation THEN
    RAISE NOTICE 'OK [R1]: несуществующий category_id отклонён по FK';
  END;

  -- 2.4 ON DELETE RESTRICT: нельзя удалить вариант, который уже есть в заказе (PG 16: 23503, PG 18: 23001)
  BEGIN
    DELETE FROM product_variants WHERE id = v_used_variant_id;
    RAISE EXCEPTION 'Ожидался отказ ON DELETE RESTRICT при удалении варианта с заказами';
  EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN
    RAISE NOTICE 'OK [R1]: ON DELETE RESTRICT защитил вариант с историей заказов';
  END;

  -- 2.5 UNIQUE: дубль комплектации (product_id, scale_mm, is_primed)
  BEGIN
    INSERT INTO product_variants (product_id, label, scale_mm, is_primed, price_rub, stock)
    VALUES (v_knight_id, '32 мм дубль', 32, false, 800, 1);
    RAISE EXCEPTION 'Ожидался отказ UNIQUE для дубля комплектации';
  EXCEPTION WHEN unique_violation THEN
    RAISE NOTICE 'OK [R1]: дубль комплектации (product_id, scale_mm, is_primed) отклонён';
  END;

  -- 2.6 Составной PK: дубль позиции в одном заказе
  BEGIN
    INSERT INTO order_items (order_id, variant_id, quantity, unit_price_rub)
    VALUES (1, v_used_variant_id, 1, 990);
    RAISE EXCEPTION 'Ожидался отказ PK для дубля позиции в заказе';
  EXCEPTION WHEN unique_violation THEN
    RAISE NOTICE 'OK [R1]: дубль (order_id, variant_id) в order_items отклонён';
  END;

  -- 2.7 Границы CHECK: цена 0, отрицательный остаток, некорректный статус и email
  BEGIN
    INSERT INTO product_variants (product_id, label, scale_mm, is_primed, price_rub, stock)
    VALUES (v_knight_id, '75 мм', 75, false, 0, 2);
    RAISE EXCEPTION 'Ожидался отказ CHECK для price_rub = 0';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'OK [R1]: нулевая цена отклонена';
  END;

  BEGIN
    INSERT INTO orders (contact_email, customer_name, phone, status)
    VALUES ('not-an-email', 'Иван', '+7 900 000-00-00', 'received');
    RAISE EXCEPTION 'Ожидался отказ CHECK для некорректного email';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'OK [R1]: некорректный contact_email отклонён';
  END;

  BEGIN
    INSERT INTO orders (contact_email, customer_name, phone, status)
    VALUES ('test@example.com', 'Иван', '+7 900 000-00-00', 'cancelled');
    RAISE EXCEPTION 'Ожидался отказ CHECK для недопустимого статуса заказа';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'OK [R1]: недопустимый статус заказа отклонён';
  END;
END $$;

-- 3. Проверка транзакции оформления заказа и отката (ROLLBACK) при нехватке остатка
DO $$
DECLARE
  v_var_ok BIGINT := (
    SELECT pv.id FROM product_variants pv JOIN products p ON p.id = pv.product_id
    WHERE p.slug = 'stranger-knight' AND pv.scale_mm = 32 AND pv.is_primed = false
  );
  v_var_low BIGINT := (
    SELECT pv.id FROM product_variants pv JOIN products p ON p.id = pv.product_id
    WHERE p.slug = 'stranger-knight' AND pv.scale_mm = 50 AND pv.is_primed = true
  );
  v_stock_ok_before INTEGER;
  v_stock_low_before INTEGER;
  v_orders_before INTEGER;
  v_new_order_id BIGINT;
BEGIN
  SELECT stock INTO v_stock_ok_before FROM product_variants WHERE id = v_var_ok;
  SELECT stock INTO v_stock_low_before FROM product_variants WHERE id = v_var_low;
  SELECT COUNT(*) INTO v_orders_before FROM orders;

  -- Вложенный блок (SAVEPOINT): первая позиция списывается, вторая превышает остаток (stock = 1, просим 2)
  BEGIN
    INSERT INTO orders (contact_email, customer_name, phone)
    VALUES ('rollback.test@example.com', 'Тест Отката', '+7 999 000-00-00')
    RETURNING id INTO v_new_order_id;

    UPDATE product_variants SET stock = stock - 1 WHERE id = v_var_ok;
    INSERT INTO order_items (order_id, variant_id, quantity, unit_price_rub)
    VALUES (v_new_order_id, v_var_ok, 1, 790);

    -- Здесь срабатывает CHECK (stock >= 0) и откатывает весь блок
    UPDATE product_variants SET stock = stock - 2 WHERE id = v_var_low;

    RAISE EXCEPTION 'Ожидался отказ при списании сверх остатка';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'OK [R1]: списание сверх остатка отклонено, выполнен откат транзакции';
  END;

  -- Сверка после отката: остаток первой позиции и число заказов не изменились
  IF (SELECT stock FROM product_variants WHERE id = v_var_ok) <> v_stock_ok_before THEN
    RAISE EXCEPTION 'Ошибка отката: остаток первой позиции изменился!';
  END IF;
  IF (SELECT stock FROM product_variants WHERE id = v_var_low) <> v_stock_low_before THEN
    RAISE EXCEPTION 'Ошибка отката: остаток второй позиции изменился!';
  END IF;
  IF (SELECT COUNT(*) FROM orders) <> v_orders_before THEN
    RAISE EXCEPTION 'Ошибка отката: остался лишний заказ!';
  END IF;

  RAISE NOTICE 'OK [R1]: после отката остатки (% и %) и число заказов (%) полностью сохранены',
    v_stock_ok_before, v_stock_low_before, v_orders_before;
END $$;
