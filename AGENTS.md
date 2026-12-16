# AGENTS.md

Инструкции для работы с репозиторием учебного группового проекта **«Ромбоикосододекаэдр»** — интернет-магазина коллекционных и кастомных 3D-печатных миниатюр под самостоятельную роспись.

## Основные документы

Перед любой задачей проверяй актуальные правила и контракты в `docs/`:
- [docs/spec.md](docs/spec.md) — сценарии первой версии, роли, перенос данных гостя и критерии приёмки.
- [docs/api-and-db.md](docs/api-and-db.md) — контракт REST API, ER-диаграмма в 3НФ/BCNF и релизы БД `R1 → R2 → R3`.
- [docs/workflow.md](docs/workflow.md) — ветки, стиль коммитов, 4 зоны ответственности и план из 32 задач.
- [docs/deploy.md](docs/deploy.md) — схема облачного развёртывания (Neon, Render, Vercel) и ограничения бесплатных тарифов.

## Проектные скилы (`.agents/skills/`)

Перед правками в соответствующей зоне открывай процедурный скил с паттернами и частыми граблями:
- [db-release-migration](.agents/skills/db-release-migration/SKILL.md) — изменения SQL-релизов `db/R1..R3`, проверки PG 16/18 и синхронизация `schema.prisma`.
- [api-endpoint-and-test](.agents/skills/api-endpoint-and-test/SKILL.md) — маршруты Express, валидация Zod, роли, транзакции, Multer и идемпотентные тесты Supertest.
- [ui-storefront-and-staff](.agents/skills/ui-storefront-and-staff/SKILL.md) — правила палитры Romanuke №4684, запреты (`placeholder`, `<select>`, `rounded-*`, `bg-white`), `StyledSelect`, `.staff-theme` и E2E.

## Стек

- **Фронтенд:** Vite, React, TypeScript, Tailwind CSS, React Router, ESLint, Vitest.
- **Бэкенд:** Express, TypeScript, Zod, Prisma ORM, bcrypt, JWT (`HttpOnly` cookie), Multer, Supertest.
- **База данных:** PostgreSQL (три последовательных SQL-релиза `R1 → R2 → R3`).
- **E2E:** Playwright.

## Ключевые ограничения

- **Интерфейс:** палитра Romanuke №4684 (`#181913`, `#22241C`, `#FDE844`, `#C8B72A`, `#E1E0C3`, `#F5F4EA`, `#8B8A74`), шрифты `Unbounded` и `Golos Text`, `border-radius: 0px`, без `placeholder`, без нативного `<select>`, без `bg-white`, светлая оливковая тема для `/staff`.
- **База данных:** строгая 3НФ/BCNF, `ON DELETE RESTRICT` для истории заказов, `btrim(...) <> ''` для обязательных текстовых полей. Схема, `CHECK` и `v_product_reviews` ведутся в `db/R1..R3/`; не запускать `prisma db push` поверх рабочей базы.
- **Код и безопасность:** простые, объяснимые решения без лишних библиотек; не коммитить `.env`, ключи и пароли.

## Команды проверки перед PR

- **БД (`db/`):**
  ```bash
  PGPASSWORD=rhombicosi_dev_password psql -v ON_ERROR_STOP=1 -h localhost -U rhombicosi -d rhombicosi -f db/R1/001_schema.sql
  PGPASSWORD=rhombicosi_dev_password psql -v ON_ERROR_STOP=1 -h localhost -U rhombicosi -d rhombicosi -f db/R1/002_seed.sql
  PGPASSWORD=rhombicosi_dev_password psql -v ON_ERROR_STOP=1 -h localhost -U rhombicosi -d rhombicosi -f db/R1/003_checks.sql
  PGPASSWORD=rhombicosi_dev_password psql -v ON_ERROR_STOP=1 -h localhost -U rhombicosi -d rhombicosi -f db/R2/001_migration.sql
  PGPASSWORD=rhombicosi_dev_password psql -v ON_ERROR_STOP=1 -h localhost -U rhombicosi -d rhombicosi -f db/R2/002_checks.sql
  PGPASSWORD=rhombicosi_dev_password psql -v ON_ERROR_STOP=1 -h localhost -U rhombicosi -d rhombicosi -f db/R3/001_migration.sql
  PGPASSWORD=rhombicosi_dev_password psql -v ON_ERROR_STOP=1 -h localhost -U rhombicosi -d rhombicosi -f db/R3/002_checks.sql
  ```
- **Сервер (`server/`):** `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`.
- **Клиент (`client/`):** `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`.
- **E2E (`e2e/`):** `npm run typecheck`, `npm run test` (после `npm run build` в `client/`).

## Git и Pull Request

- Одна задача — одна короткая ветка от `main` и один Pull Request в своей зоне ответственности.
- Формат коммитов: `<тип>(<область>): <что сделано>` на русском (пример: `docs: добавлен AGENTS.md`).
- Заполнять шаблон описания PR, указывать связанную Issue (`Closes #<номер>`) и сливать PR через **Create a merge commit**.
