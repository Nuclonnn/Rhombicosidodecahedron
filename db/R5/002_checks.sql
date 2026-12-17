-- Проверки релиза R5 (статус cancelled, индексы, согласованность delivery_methods)

DO $$
DECLARE
  v_idx_exists BOOLEAN;
BEGIN
  -- 1. Избыточный индекс удалён
  SELECT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public' AND indexname = 'idx_product_variants_product'
  ) INTO v_idx_exists;
  IF v_idx_exists THEN
    RAISE EXCEPTION 'Индекс idx_product_variants_product должен быть удалён';
  END IF;
  RAISE NOTICE 'OK [R5]: избыточный индекс idx_product_variants_product удалён';

  -- 2. Новый индекс на custom_requests создан
  SELECT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public' AND indexname = 'idx_custom_requests_status_created'
  ) INTO v_idx_exists;
  IF NOT v_idx_exists THEN
    RAISE EXCEPTION 'Индекс idx_custom_requests_status_created не найден';
  END IF;
  RAISE NOTICE 'OK [R5]: индекс idx_custom_requests_status_created создан';

  -- 3. Статус cancelled разрешён, произвольный — запрещён
  BEGIN
    INSERT INTO orders (contact_email, customer_name, phone, delivery_method_code, delivery_rub, status)
    VALUES ('r5-check@example.com', 'Тест', '+7 900 000-00-00', 'pickup', 0, 'cancelled');
    DELETE FROM orders WHERE contact_email = 'r5-check@example.com';
    RAISE NOTICE 'OK [R5]: статус cancelled принимается CHECK-ограничением';
  END;

  BEGIN
    INSERT INTO orders (contact_email, customer_name, phone, delivery_method_code, delivery_rub, status)
    VALUES ('r5-bad@example.com', 'Тест', '+7 900 000-00-00', 'pickup', 0, 'unknown_status');
    RAISE EXCEPTION 'Ожидалась ошибка CHECK на недопустимый статус заказа';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'OK [R5]: недопустимый статус заказа отклонён';
  END;

  -- 4. delivery_methods.requires_address согласован с pickup / <> pickup
  BEGIN
    INSERT INTO delivery_methods (code, name, current_price_rub, requires_address)
    VALUES ('drone_no_addr', 'Дрон без адреса', 500, false);
    RAISE EXCEPTION 'Ожидалась ошибка CHECK на requires_address = false для <> pickup';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'OK [R5]: несогласованный способ доставки отклонён';
  END;
END $$;
