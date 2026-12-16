---
name: db-release-migration
description: Регламент изменения схемы PostgreSQL поверх релизов db/R1..R3, написания SQL-проверок и синхронизации server/prisma/schema.prisma. Используй при любых правках таблиц, ограничений CHECK, представлений или миграций БД.
---

# Изменение схемы PostgreSQL (`db/` и Prisma)

## Главные правила

- **Источник истины — SQL в `db/`**, а не Prisma. Никогда не запускай `prisma db push` поверх заполненной базы: это сбросит ручные `CHECK`-ограничения и представление `v_product_reviews`.
- **3НФ / BCNF без компромиссов:**
  - Не храни вычисляемые столбцы (`total_rub`, `verified_purchase` и т.п.) — считай их в запросах или SQL-представлениях.
  - Не дублируй названия товаров, категорий и материалов в `order_items` (связи держим через `ON DELETE RESTRICT`, а скрытие товаров делаем флагом `products.is_active = false`).
  - Исторические цены (`order_items.unit_price_rub`, `orders.delivery_rub`) и контакты получателя в заказе — это зафиксированные атрибуты конкретного заказа, а не транзитивная зависимость.
- **Обязательные ограничения:**
  - Все обязательные текстовые поля проверяй через `btrim(...) <> ''`.
  - Для необязательных текстовых полей (`image_url`, `staff_note`, `delivery_address`) запрещай пустые/пробельные строки (`IS NULL OR btrim(...) <> ''`).
  - Почту в `users.email` нормализуй (`email = lower(btrim(email))`).

## Расширение заполненной таблицы

Если добавляешь `NOT NULL`-столбец в уже заполненную таблицу, делай это в три шага внутри `BEGIN; ... COMMIT;`:
1. `ALTER TABLE ... ADD COLUMN ...` (временно nullable).
2. `UPDATE ... SET ... WHERE ... IS NULL` (перенос существующих строк).
3. `ALTER TABLE ... ALTER COLUMN ... SET NOT NULL` + `ADD CONSTRAINT ...`.

## Совместимость PostgreSQL 16 (Docker/CI) и PostgreSQL 18 (локально)

В `00X_checks.sql` при проверке `ON DELETE RESTRICT` всегда перехватывай оба кода ошибки:

```sql
EXCEPTION WHEN foreign_key_violation OR restrict_violation THEN
  RAISE NOTICE 'OK: ON DELETE RESTRICT сработал';
```

*(PostgreSQL 16 поднимает `23503`, а PostgreSQL 18 — `23001`.)*

## Синхронизация с Prisma и проверка

1. Отрази изменения в `server/prisma/schema.prisma` через `@map` / `@@map` с точными `onDelete: Restrict` / `Cascade`.
2. Выполни `npx prisma generate` в `server/`.
3. Прогони всю цепочку SQL на чистой базе с `-v ON_ERROR_STOP=1`: `R1/001..003` → `R2/001..002` → `R3/001..002` (+ новый релиз, если добавлен) и проверь откат `rollback.sql`.
