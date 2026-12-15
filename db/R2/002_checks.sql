-- Проверки сохранности данных R1, привязки гостевых заказов и ограничений R2

-- 1. Сверка всех заказов (R1 + новый курьерский заказ R2) с вычисленной итоговой суммой
SELECT
  o.id,
  o.user_id,
  o.contact_email,
  o.delivery_method_code,
  o.delivery_rub,
  SUM(oi.quantity * oi.unit_price_rub) + o.delivery_rub AS computed_total_rub,
  o.status
FROM orders o
JOIN order_items oi ON oi.order_id = o.id
GROUP BY o.id, o.user_id, o.contact_email, o.delivery_method_code, o.delivery_rub, o.status
ORDER BY o.id;

-- 2. Проверка сохранности исходных данных R1 и привязки гостевых заказов
DO $$
DECLARE
  v_customer_id BIGINT := (SELECT id FROM users WHERE email = 'customer@demo.ru');
  v_order1 RECORD;
  v_order3 RECORD;
  v_r1_items_sum INTEGER;
BEGIN
  SELECT * INTO v_order1 FROM orders WHERE id = 1;
  SELECT * INTO v_order3 FROM orders WHERE id = 3;

  -- Заказ №1 из R1 сохранил статус, стал pickup / 0 ₽ и привязался к customer@demo.ru
  IF v_order1.delivery_method_code <> 'pickup'
     OR v_order1.delivery_rub <> 0
     OR v_order1.delivery_address IS NOT NULL
     OR v_order1.user_id <> v_customer_id THEN
    RAISE EXCEPTION 'Нарушена миграция заказа №1 из R1';
  END IF;

  -- Заказ №3 гостя guest.perm@example.com остался без user_id
  IF v_order3.delivery_method_code <> 'pickup'
     OR v_order3.delivery_rub <> 0
     OR v_order3.user_id IS NOT NULL THEN
    RAISE EXCEPTION 'Нарушена миграция гостевого заказа №3 из R1';
  END IF;

  -- Сумма всех позиций трёх исходных заказов R1 не изменилась (990 + 1150 + 1590 + 2*950 = 5630)
  SELECT SUM(quantity * unit_price_rub) INTO v_r1_items_sum
  FROM order_items
  WHERE order_id IN (1, 2, 3);

  IF v_r1_items_sum <> 5630 THEN
    RAISE EXCEPTION 'Сумма позиций R1 изменилась: ожидалось 5630, получено %', v_r1_items_sum;
  END IF;

  RAISE NOTICE 'OK [R2]: все 3 исходных заказа R1 сохранены (сумма позиций = 5630 ₽), заказы customer@demo.ru привязаны к аккаунту';
END $$;

-- 3. Негативные проверки ограничений R2
DO $$
DECLARE
  v_customer_id BIGINT := (SELECT id FROM users WHERE email = 'customer@demo.ru');
  v_knight_id BIGINT := (SELECT id FROM products WHERE slug = 'stranger-knight');
BEGIN
  -- 3.1 Курьер без адреса (NULL) и с пробельным адресом
  BEGIN
    INSERT INTO orders (contact_email, customer_name, phone, delivery_method_code, delivery_address, delivery_rub)
    VALUES ('a@example.com', 'Иван', '+7 900 111-11-11', 'courier', NULL, 350);
    RAISE EXCEPTION 'Ожидался отказ CHECK для курьера без адреса';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'OK [R2]: курьерский заказ с NULL-адресом отклонён';
  END;

  BEGIN
    INSERT INTO orders (contact_email, customer_name, phone, delivery_method_code, delivery_address, delivery_rub)
    VALUES ('a@example.com', 'Иван', '+7 900 111-11-11', 'courier', '   ', 350);
    RAISE EXCEPTION 'Ожидался отказ CHECK для курьера с пробельным адресом';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'OK [R2]: курьерский заказ с пустым/пробельным адресом отклонён';
  END;

  -- 3.2 Самовывоз с указанным адресом
  BEGIN
    INSERT INTO orders (contact_email, customer_name, phone, delivery_method_code, delivery_address, delivery_rub)
    VALUES ('a@example.com', 'Иван', '+7 900 111-11-11', 'pickup', 'ул. Ленина, 1', 0);
    RAISE EXCEPTION 'Ожидался отказ CHECK для самовывоза с заполненным адресом';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'OK [R2]: самовывоз с лишним адресом отклонён';
  END;

  -- 3.3 Несуществующий способ доставки (FK) и отрицательная стоимость доставки (CHECK)
  BEGIN
    INSERT INTO orders (contact_email, customer_name, phone, delivery_method_code, delivery_address, delivery_rub)
    VALUES ('a@example.com', 'Иван', '+7 900 111-11-11', 'drone', 'ул. Ленина, 1', 350);
    RAISE EXCEPTION 'Ожидался отказ FK для несуществующего delivery_method_code';
  EXCEPTION WHEN foreign_key_violation THEN
    RAISE NOTICE 'OK [R2]: несуществующий способ доставки отклонён по FK';
  END;

  BEGIN
    INSERT INTO orders (contact_email, customer_name, phone, delivery_method_code, delivery_address, delivery_rub)
    VALUES ('a@example.com', 'Иван', '+7 900 111-11-11', 'pickup', NULL, -50);
    RAISE EXCEPTION 'Ожидался отказ CHECK для отрицательного delivery_rub';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'OK [R2]: отрицательный delivery_rub отклонён';
  END;

  -- 3.4 Дубль в избранном (составной PK)
  BEGIN
    INSERT INTO favourites (user_id, product_id) VALUES (v_customer_id, v_knight_id);
    RAISE EXCEPTION 'Ожидался отказ UNIQUE/PK для дубля в favourites';
  EXCEPTION WHEN unique_violation THEN
    RAISE NOTICE 'OK [R2]: повторное добавление модели в favourites отклонено';
  END;

  -- 3.5 Ненормализованный email (заглавные буквы), дубль email, неверная роль
  BEGIN
    INSERT INTO users (email, password_hash, name, role)
    VALUES ('Upper@Demo.ru', 'hash', 'Тест', 'customer');
    RAISE EXCEPTION 'Ожидался отказ CHECK для ненормализованного email';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'OK [R2]: email с заглавными буквами отклонён';
  END;

  BEGIN
    INSERT INTO users (email, password_hash, name, role)
    VALUES ('customer@demo.ru', 'hash', 'Дубль', 'customer');
    RAISE EXCEPTION 'Ожидался отказ UNIQUE для дубля email';
  EXCEPTION WHEN unique_violation THEN
    RAISE NOTICE 'OK [R2]: дубль users.email отклонён';
  END;

  BEGIN
    INSERT INTO users (email, password_hash, name, role)
    VALUES ('badrole@demo.ru', 'hash', 'Тест', 'superadmin');
    RAISE EXCEPTION 'Ожидался отказ CHECK для недопустимой роли';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'OK [R2]: недопустимая роль пользователя отклонена';
  END;

  -- 3.6 ON DELETE RESTRICT: нельзя удалить пользователя с заказами (PG 16: 23503, PG 18: 23001)
  BEGIN
    DELETE FROM users WHERE id = v_customer_id;
    RAISE EXCEPTION 'Ожидался отказ ON DELETE RESTRICT при удалении пользователя с заказами';
  EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN
    RAISE NOTICE 'OK [R2]: ON DELETE RESTRICT защитил пользователя с историей заказов';
  END;
END $$;
