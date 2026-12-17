-- Безопасный откат R5 -> R4 (останавливается, если в orders есть отменённые заказы)

BEGIN;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM orders WHERE status = 'cancelled') THEN
    RAISE EXCEPTION 'Откат R5 остановлен: в orders есть заказы со статусом cancelled';
  END IF;
END $$;

DROP INDEX IF EXISTS idx_custom_requests_status_created;

ALTER TABLE delivery_methods
  DROP CONSTRAINT IF EXISTS delivery_methods_requires_address_consistent;

CREATE INDEX IF NOT EXISTS idx_product_variants_product
  ON product_variants (product_id);

ALTER TABLE orders
  DROP CONSTRAINT IF EXISTS orders_status_valid,
  ADD CONSTRAINT orders_status_valid CHECK (
    status IN ('received', 'printing', 'ready', 'issued')
  );

COMMIT;
