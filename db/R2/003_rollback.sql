-- Безопасный откат R2 -> R1 (выполняется только если нет курьерских заказов)

BEGIN;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM orders WHERE delivery_method_code <> 'pickup') THEN
    RAISE EXCEPTION 'Откат R2 остановлен: в orders есть курьерские заказы, их данные будут потеряны';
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
