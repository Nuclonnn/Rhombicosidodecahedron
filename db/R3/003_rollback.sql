-- Безопасный откат R3 -> R2 (останавливается, если в reviews или custom_requests есть данные)

BEGIN;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM custom_requests) OR EXISTS (SELECT 1 FROM reviews) THEN
    RAISE EXCEPTION 'Откат R3 остановлен: в custom_requests или reviews есть данные, они будут потеряны';
  END IF;
END $$;

DROP VIEW IF EXISTS v_product_reviews;
DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS custom_requests;

COMMIT;
