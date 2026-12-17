# Контракт API и модель данных

Документ фиксирует общий договор между фронтендом, серверным API и базой данных PostgreSQL. Схема БД приведена к 3НФ/BCNF и разбита на три последовательных релиза (`R1 → R2 → R3`).

## 1. Общие правила API

- Все серверные маршруты начинаются с `/api`.
- Формат обмена — JSON (`application/json`), кроме загрузки файла модели в кастомной заявке (`multipart/form-data`).
- Сессия хранится в `HttpOnly` cookie с подписанным JWT-токеном (фронтенд отправляет запросы с `credentials: 'include'`).
- Единый формат ошибок:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Укажите адрес для курьерской доставки"
  }
}
```

### Коды ошибок API

| HTTP | Код | Когда возвращается |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` | Неверные поля запроса, пустая корзина, запрещённый формат или размер файла |
| `401` | `UNAUTHORIZED` | Нет действующей сессии для защищённого маршрута |
| `401` | `INVALID_CREDENTIALS` | Почта уже зарегистрирована, но введён неверный пароль |
| `403` | `FORBIDDEN` | Недостаточно прав роли (`customer` пытается открыть `/api/staff/*` или `manager` меняет товары) |
| `404` | `NOT_FOUND` | Маршрут или запрашиваемая запись не найдены |
| `409` | `CONFLICT` | Нарушение уникальности или недопустимый переход статуса (например, повторный отзыв) |
| `409` | `INSUFFICIENT_STOCK` | Не хватает остатка по одному из вариантов при оформлении заказа (в `details` передаются `variantId` и `available`) |

## 2. Маршруты API

### Служебные и авторизация

| Метод и путь | Доступ | Назначение |
| --- | --- | --- |
| `GET /api/health` | Все | Проверка доступности сервера (`{ "status": "ok" }`) |
| `POST /api/auth/enter` | Все | Единый вход или регистрация по `{ email, password, guestFavourites? }` (почта нормализуется, пароль от 6 символов). При неверном пароле — `401 INVALID_CREDENTIALS`. При успехе привязывает гостевые заказы/заявки, переносит избранное и возвращает `{ user, isNewUser, migrated: { orders, customRequests, favourites } }` |
| `GET /api/auth/me` | Все | Возвращает текущего пользователя (`id`, `email`, `name`, `role`) или `{ user: null }` для гостя |
| `POST /api/auth/logout` | Все | Очищает cookie сессии (идемпотентно) |

### Каталог и отзывы

| Метод и путь | Доступ | Назначение |
| --- | --- | --- |
| `GET /api/categories` | Все | Справочник 5 направлений каталога (`slug`, `name`, `description`) |
| `GET /api/products` | Все | Список активных моделей (`is_active = true`). Параметры: `q`, `category`, `material`, `sort` (`popular` \| `price_asc` \| `price_desc`) |
| `GET /api/products/:slug` | Все | Карточка модели с категорией, материалом и массивом вариантов (`variants`) |
| `GET /api/products/:slug/reviews` | Все | Отзывы из `v_product_reviews`; каждый отзыв содержит флаг `verifiedPurchase: boolean` |
| `POST /api/products/:slug/reviews` | Вошедшие | Добавить отзыв (`rating` 1–5, `comment`); один отзыв от пользователя на модель |

### Избранное, заказы и кастомная печать

| Метод и путь | Доступ | Назначение |
| --- | --- | --- |
| `GET /api/favourites` | Вошедшие | Список `productId` в избранном |
| `POST /api/favourites/:productId` | Вошедшие | Добавить модель в избранное |
| `DELETE /api/favourites/:productId` | Вошедшие | Убрать модель из избранного |
| `POST /api/orders` | Гость и вошедшие | Оформление заказа (`contactEmail`, `customerName`, `phone`, `deliveryMethodCode`, `deliveryAddress?`, `items`). Цены и доставка берутся из БД; в одной транзакции проверяется и списывается остаток `stock` |
| `GET /api/orders/my` | Вошедшие | Заказы текущего пользователя (включая привязанные гостевые) с вычисленным `totalRub` |
| `POST /api/orders/:id/cancel` | Вошедшие | Отмена собственного заказа в статусе `received` с возвратом остатков в транзакции |
| `POST /api/custom-requests` | Гость и вошедшие | Отправка заявки на печать/моделирование (файл `.stl/.obj/.3mf/.zip` до 20 МБ или ссылка, описание, `contactEmail`) |
| `GET /api/custom-requests/my` | Вошедшие | Кастомные заявки пользователя вместе с оценкой `quotedPriceRub` и `staffNote` |

### Панель сотрудника (`/api/staff`)

| Метод и путь | Роли | Назначение |
| --- | --- | --- |
| `GET /api/staff/orders` | `manager`, `admin` | Список всех заказов (фильтр по `status`) |
| `PATCH /api/staff/orders/:id/status` | `manager`, `admin` | Смена статуса заказа (`received` → `printing` → `ready` → `issued`, либо `cancelled` до выдачи с возвратом остатков) |
| `GET /api/staff/custom-requests` | `manager`, `admin` | Список всех кастомных заявок |
| `PATCH /api/staff/custom-requests/:id` | `manager`, `admin` | Обновление статуса, цены `quotedPriceRub` и комментария `staffNote` |
| `PATCH /api/staff/variants/:id/stock` | `manager`, `admin` | Обновление остатка по варианту модели |
| `POST /api/staff/products` | Только `admin` | Создание нового товара с вариантами |
| `PATCH /api/staff/products/:id` | Только `admin` | Редактирование товара и вариантов |
| `DELETE /api/staff/products/:id` | Только `admin` | Мягкое скрытие товара (`is_active = false`), история заказов сохраняется |

## 3. Итоговая ER-диаграмма (PostgreSQL, 3НФ/BCNF)

Prisma ORM подключается к этой же схеме через `@map` / `@@map`.

```mermaid
erDiagram
  categories ||--o{ products : "включает"
  materials ||--o{ products : "используется в"
  products ||--o{ product_variants : "имеет комплектации"
  delivery_methods ||--o{ orders : "способ получения"
  users |o--o{ orders : "владелец (0..1)"
  users |o--o{ custom_requests : "автор (0..1)"
  users ||--o{ reviews : "пишет"
  products ||--o{ reviews : "получает"
  users ||--o{ favourites : "добавляет"
  products ||--o{ favourites : "в избранном"
  orders ||--o{ order_items : "содержит"
  product_variants ||--o{ order_items : "позиция"

  categories {
    bigint id PK
    text slug UK
    text name UK
    text description
  }

  materials {
    bigint id PK
    text code UK
    text name UK
  }

  products {
    bigint id PK
    bigint category_id FK
    bigint material_id FK
    text slug UK
    text title
    text description
    text image_url
    boolean is_active
    timestamptz created_at
  }

  product_variants {
    bigint id PK
    bigint product_id FK
    text label
    int scale_mm
    boolean is_primed
    int price_rub
    int stock
  }

  delivery_methods {
    text code PK
    text name UK
    int current_price_rub
    boolean requires_address
  }

  users {
    bigint id PK
    text email UK
    text password_hash
    text name
    text role
    timestamptz created_at
  }

  orders {
    bigint id PK
    bigint user_id FK
    text contact_email
    text customer_name
    text phone
    text delivery_method_code FK
    text delivery_address
    int delivery_rub
    text status
    timestamptz created_at
  }

  order_items {
    bigint order_id PK,FK
    bigint variant_id PK,FK
    int quantity
    int unit_price_rub
  }

  favourites {
    bigint user_id PK,FK
    bigint product_id PK,FK
    timestamptz created_at
  }

  custom_requests {
    bigint id PK
    bigint user_id FK
    text contact_email
    text work_type
    text description
    text file_url
    text external_link
    text status
    int quoted_price_rub
    text staff_note
    timestamptz created_at
  }

  reviews {
    bigint id PK
    bigint product_id FK
    bigint user_id FK
    int rating
    text comment
    timestamptz created_at
  }
```

### Ключевые решения по нормализации (3НФ / BCNF)

- **Без вычисляемых столбцов:** итоговая сумма заказа `total_rub` не хранится в `orders`, а вычисляется из `order_items` (`SUM(quantity * unit_price_rub) + delivery_rub`); флаг `verified_purchase` не хранится в `reviews`, а вычисляется в SQL-представлении `v_product_reviews`.
- **Без дублей справочников:** направления (`categories`), материалы (`materials`) и способы получения (`delivery_methods`) вынесены в отдельные справочники; названия товаров и вариантов не дублируются в `order_items` (связи защищены `ON DELETE RESTRICT`, товары скрываются флагом `is_active = false`).
- **Исторические цены в заказе:** `order_items.unit_price_rub` и `orders.delivery_rub` — это зафиксированные цены на момент оформления конкретного заказа (не транзитивная зависимость от текущего прайса: изменение цены в каталоге или тарифа доставки не должно менять старые заказы).
- **Контакты получателя в заказе и заявке:** `contact_email`, `customer_name` и `phone` относятся к конкретному заказу/заявке (гостевое оформление или заказ на другого получателя), поэтому не зависят от `user_id`.
- **Ключи и ограничения:** у `product_variants` задан альтернативный ключ `UNIQUE (product_id, scale_mm, is_primed)`; у `order_items` составной ключ `(order_id, variant_id)`; у `favourites` составной ключ `(user_id, product_id)`; у `reviews` уникальность `(product_id, user_id)`; `products.image_url` допускает `NULL` (модель можно создать без фото); для всех обязательных текстовых полей проверяется `btrim(...) <> ''`.

### Коды справочников (единые для БД, API и фильтров URL)

- **Категории (`categories.slug`):** `tabletop`, `scifi`, `terrain`, `cosplay`, `decor`.
- **Материалы (`materials.code`):** `resin_16k`, `pla`.
- **Способы получения (`delivery_methods.code`):** `pickup`, `courier`.

## 4. Эволюция базы данных по релизам (`R1 → R2 → R3`)

База развивается тремя последовательными SQL-релизами с миграциями на заполненных данных (и короткими скриптами отката для R2 и R3):

| Релиз | Что появляется | Ключевые ограничения SQL | Что проверяем в тестах БД |
| --- | --- | --- | --- |
| **R1** | `categories`, `materials`, `products`, `product_variants`, `orders`, `order_items` (самовывоз для гостей) | `NOT NULL`, `btrim(...) <> ''`, `CHECK (stock >= 0, price_rub > 0, quantity > 0)`, `UNIQUE (product_id, scale_mm, is_primed)`, `PK (order_id, variant_id)`, `ON DELETE RESTRICT` | Транзакция оформления заказа и откат `ROLLBACK` при нехватке остатка; пустые строки, несуществующие FK, запрет удаления товара с историей, дубль варианта |
| **R2** | `users`, `delivery_methods`, `favourites`; расширение `orders` (`user_id`, `delivery_method_code`, `delivery_address`, `delivery_rub`) и привязка гостевых заказов | `UNIQUE (email)`, `PK (user_id, product_id)`, `CHECK` соответствия `delivery_method_code` и `delivery_address`, `ON DELETE RESTRICT` для истории (`ON DELETE CASCADE` на `favourites.user_id`) | Сохранность старых заказов R1 после миграции, привязка гостевого заказа по почте, курьер без адреса и самовывоз с адресом, дубль в избранном, откат миграции |
| **R3** | `custom_requests`, `reviews`, представление `v_product_reviews` (флаг `verified_purchase`) | `CHECK` (файл или ссылка обязательны; при статусе оценки цена `> 0`), `CHECK (rating BETWEEN 1 AND 5)`, `UNIQUE (product_id, user_id)` | Заявка без файла и ссылки, перевод в `quoted` без цены, оценка вне `1–5`, второй отзыв на ту же модель, расчёт `verified_purchase` в `v_product_reviews`, регрессия R1/R2 и откат |

*(Поверх основных трёх релизов в `db/` также лежат дополнительные миграции `R4` — расширение каталога до 24 моделей и фото — и `R5` — статус отмены `cancelled` и правки индексов/ограничений.)*
