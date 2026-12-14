# Релиз R1 — Каталог и базовый заказ (самовывоз)

## Основной сценарий

Покупатель выбирает модель из каталога, указывает комплектацию (масштаб и наличие грунта) и оформляет заказ на самовывоз, оставляя контактные данные. Создание заказа и списание остатка выполняются в одной транзакции.

## Границы R1

- Все заказы в R1 оформляются только на самовывоз и без регистрации аккаунта.
- Учётные записи, курьерская доставка и избранное перенесены в R2.
- Кастомные заявки на 3D-печать и отзывы покупателей перенесены в R3.

## ER-диаграмма R1

```mermaid
erDiagram
  categories ||--o{ products : "включает"
  materials ||--o{ products : "материал"
  products ||--o{ product_variants : "комплектации"
  orders ||--o{ order_items : "позиции"
  product_variants ||--o{ order_items : "вариант"
```

## Принятые решения

- Справочники `categories` и `materials` вынесены в отдельные таблицы (3НФ, нет повторов названий).
- `products.image_url` допускает `NULL` (модель можно добавить без фото), но пустая строка `''` отклоняется.
- У `product_variants` задан альтернативный ключ `(product_id, scale_mm, is_primed)`.
- В `order_items` составной первичный ключ `(order_id, variant_id)` и историческая цена `unit_price_rub` на момент покупки; итоговая сумма заказа не хранится в `orders`, а вычисляется по позициям.
- Внешние ключи на таблицы истории используют `ON DELETE RESTRICT`.

## Порядок запуска (PostgreSQL)

```bash
psql -v ON_ERROR_STOP=1 -h localhost -U rhombicosi -d rhombicosi -f db/R1/001_schema.sql
psql -v ON_ERROR_STOP=1 -h localhost -U rhombicosi -d rhombicosi -f db/R1/002_seed.sql
psql -v ON_ERROR_STOP=1 -h localhost -U rhombicosi -d rhombicosi -f db/R1/003_checks.sql
```
