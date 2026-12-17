-- Релиз R5: статус отмены заказа ('cancelled') и правки аудита БД
-- (индексы и согласование delivery_methods.requires_address с orders_delivery_consistency).

BEGIN;

-- 1. Расширяем допустимые статусы заказа значением 'cancelled'
ALTER TABLE orders
  DROP CONSTRAINT IF EXISTS orders_status_valid,
  ADD CONSTRAINT orders_status_valid CHECK (
    status IN ('received', 'printing', 'ready', 'issued', 'cancelled')
  );

-- 2. Удаляем избыточный индекс (покрыт левым префиксом UNIQUE (product_id, scale_mm, is_primed))
DROP INDEX IF EXISTS idx_product_variants_product;

-- 3. Согласуем delivery_methods.requires_address с CHECK orders_delivery_consistency
ALTER TABLE delivery_methods
  DROP CONSTRAINT IF EXISTS delivery_methods_requires_address_consistent,
  ADD CONSTRAINT delivery_methods_requires_address_consistent CHECK (
    (code = 'pickup' AND requires_address = false)
    OR (code <> 'pickup' AND requires_address = true)
  );

-- 4. Индекс для фильтрации кастомных заявок по статусу с сортировкой по дате
CREATE INDEX IF NOT EXISTS idx_custom_requests_status_created
  ON custom_requests (status, created_at DESC);

COMMIT;
