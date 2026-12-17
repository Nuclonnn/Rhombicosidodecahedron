-- Безопасный откат R2 -> R1 (останавливается, если есть зависимые таблицы R3 или данные R2)

BEGIN;

DO $$
BEGIN
  IF to_regclass('public.custom_requests') IS NOT NULL
     OR to_regclass('public.reviews') IS NOT NULL THEN
    RAISE EXCEPTION 'Откат R2 остановлен: сначала выполните откат R3 (custom_requests / reviews)';
  END IF;

  IF EXISTS (SELECT 1 FROM orders WHERE delivery_method_code <> 'pickup') THEN
    RAISE EXCEPTION 'Откат R2 остановлен: в orders есть курьерские заказы, их данные будут потеряны';
  END IF;

  IF EXISTS (SELECT 1 FROM favourites) OR EXISTS (SELECT 1 FROM users) THEN
    RAISE EXCEPTION 'Откат R2 остановлен: в users или favourites есть данные, они будут потеряны';
  END IF;
END $$;

DROP INDEX IF EXISTS idx_orders_user_id;

ALTER TABLE orders
  DROP CONSTRAINT IF EXISTS orders_delivery_consistency,
  DROP CONSTRAINT IF EXISTS orders_delivery_rub_non_negative,
  DROP CONSTRAINT IF EXISTS orders_delivery_method_fk,
  DROP COLUMN IF EXISTS delivery_rub,
  DROP COLUMN IF EXISTS delivery_address,
  DROP COLUMN IF EXISTS delivery_method_code,
  DROP COLUMN IF EXISTS user_id;

DROP TABLE IF EXISTS favourites;
DROP TABLE IF EXISTS delivery_methods;
DROP TABLE IF EXISTS users;

COMMIT;
