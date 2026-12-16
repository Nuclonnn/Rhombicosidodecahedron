---
name: api-endpoint-and-test
description: Регламент добавления и правки Express-маршрутов в server/src/routes/ и интеграционных тестов Supertest. Используй при работе с REST API, валидацией Zod, авторизацией, загрузкой файлов и транзакциями Prisma.
---

# Маршруты Express и тесты (`server/`)

## Контракт и обработка ошибок

- Все маршруты монтируются под `/api` в `server/src/app.ts`.
- Входящие `req.body` и `req.query` валидируй через `zod` (`safeParse`) и выбрасывай `AppError` из `src/lib/errors.ts`:
  - `400 VALIDATION_ERROR` — неверные поля, файл или границы ID (проверяй `BigInt > 0n && <= BigInt(Number.MAX_SAFE_INTEGER)`).
  - `401 UNAUTHORIZED` / `INVALID_CREDENTIALS`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`, `409 INSUFFICIENT_STOCK` (с `details: { variantId, available }`).
- `BigInt`-идентификаторы Prisma сериализуй через `toId(...)` из `src/lib/serialize.ts`.
- Роли строго в нижнем регистре: `'customer' | 'manager' | 'admin'`. Для защищённых маршрутов используй `requireAuth` и `requireRole(...)` из `src/middleware/auth.ts`.

## Типовые грабли бэкенда

- **Транзакции и гонки:**
  - При списании остатков (`orders.ts`) сортируй `variantId` по возрастанию перед `UPDATE ... WHERE stock >= qty`, чтобы избежать дедлоков.
  - При смене статуса (`staff.ts`) используй `updateMany` с прежним статусом в `where` или `$transaction`, чтобы избежать TOCTOU-гонки.
  - При массовом обновлении `product_variants` делай двухфазный сдвиг `scaleMm` внутри `$transaction`, чтобы не ловить ложный `P2002` на `UNIQUE (product_id, scale_mm, is_primed)`.
- **Файлы (`Multer 2`):** сохраняй под случайным `crypto.randomUUID()` + расширением из белого списка (`.stl`, `.obj`, `.3mf`, `.zip`), удаляй файл в `catch` при ошибке валидации, отдавай с `Content-Disposition: attachment` и `X-Content-Type-Options: nosniff`.
- **Express 4 + TypeScript:** держи `@types/express@^4.17.21` (версия 5 ломает типы `req.params`).

## Идемпотентные тесты (`server/tests/*.test.ts`)

- В начале файла с БД-тестами обязательно подключай `import 'dotenv/config';` (Vitest не читает `server/.env` сам).
- Разделяй валидационные тесты (работают без БД) и интеграционные через `describe.skipIf(!Boolean(process.env.DATABASE_URL))`.
- Используй демо-учётки из сидов R2: `customer@demo.ru`, `manager@demo.ru`, `admin@demo.ru` (пароль `demo1234`).
- Откатывай созданные/изменённые записи и тестовые файлы в `afterAll` — `npm run test` обязан проходить дважды подряд без пересоздания БД.

## Проверка перед PR

В `server/`: `npm run lint`, `npm run typecheck`, `npm run test` (дважды при правках БД-тестов), `npm run build`.
