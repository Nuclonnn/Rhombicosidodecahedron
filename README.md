# Ромбоикосододекаэдр

Интернет-магазин коллекционных и кастомных 3D-печатных миниатюр под самостоятельную роспись.

## О проекте

Сайт для пермской студии 3D-печати миниатюр, террейна, косплей-атрибутики и интерьерного декора. Фигурки печатаются из фотополимера 16K и PLA и отдаются чистыми либо в сером грунте Tamiya под самостоятельную роспись.

Основные разделы:
- витрина и каталог с поиском, фильтрами, сортировкой и карточкой товара с выбором комплектации;
- заказ индивидуальной 3D-печати и моделирования (загрузка файла или ссылка);
- корзина, избранное, оформление заказа (самовывоз / курьер) и личный кабинет с единым входом и переносом данных гостя;
- панель сотрудника (`/staff`) для обработки заказов, оценки кастомных заявок, обновления остатков и управления каталогом.

## Стек

- **Фронтенд:** Vite, React, TypeScript, Tailwind CSS, React Router.
- **Бэкенд:** Express, TypeScript, Zod, Prisma ORM, bcrypt, JWT (`HttpOnly` cookie), Multer.
- **База данных:** PostgreSQL (три последовательных SQL-релиза `R1 → R2 → R3` в 3НФ/BCNF).
- **Тесты и проверки:** ESLint, TypeScript, Vitest, Supertest, Playwright, GitHub Actions.

## Структура репозитория

```text
docs/     — спецификация, контракт API и БД, правила работы, гайд деплоя
db/       — SQL-релизы базы данных (R1, R2, R3), миграции, проверки и откаты
client/   — клиентская часть на React + TypeScript
server/   — серверное API на Express + Prisma
e2e/      — сквозные smoke-тесты Playwright
```

## Локальный запуск

### 1. База данных PostgreSQL

Поднимите PostgreSQL через Docker:

```bash
docker compose up -d
```

Или используйте локальный PostgreSQL 16+, создав пользователя `rhombicosi` и базу `rhombicosi`. Затем последовательно примените SQL-релизы `R1 → R2 → R3` (пароль по умолчанию из `docker-compose.yml` — `rhombicosi_dev_password`):

```bash
PGPASSWORD=rhombicosi_dev_password psql -v ON_ERROR_STOP=1 -h localhost -U rhombicosi -d rhombicosi -f db/R1/001_schema.sql
PGPASSWORD=rhombicosi_dev_password psql -v ON_ERROR_STOP=1 -h localhost -U rhombicosi -d rhombicosi -f db/R1/002_seed.sql
PGPASSWORD=rhombicosi_dev_password psql -v ON_ERROR_STOP=1 -h localhost -U rhombicosi -d rhombicosi -f db/R2/001_migration.sql
PGPASSWORD=rhombicosi_dev_password psql -v ON_ERROR_STOP=1 -h localhost -U rhombicosi -d rhombicosi -f db/R3/001_migration.sql
```

### 2. Сервер (`server/`)

```bash
cd server
cp .env.example .env
npm install
npm run dev
```

API запустится на `http://localhost:3001` (`GET /api/health`).

### 3. Клиент (`client/`)

```bash
cd client
npm install
npm run dev
```

Фронтенд откроется на `http://localhost:5173` (запросы `/api/*` автоматически проксируются на `:3001`).

### Тестовые учётные записи (из сидов R2)

Пароль для всех демонстрационных аккаунтов: `demo1234`.
- Покупатель: `customer@demo.ru`
- Менеджер: `manager@demo.ru`
- Администратор: `admin@demo.ru`

## Проверки качества

```bash
# Сервер
cd server && npm run lint && npm run typecheck && npm run test && npm run build

# Клиент
cd client && npm run lint && npm run typecheck && npm run test && npm run build

# E2E (после сборки client)
cd e2e && npm run typecheck && npm run test
```

## Документация

- [docs/spec.md](docs/spec.md) — спецификация MVP, роли и бизнес-правила
- [docs/api-and-db.md](docs/api-and-db.md) — контракт REST API и ER-диаграмма БД
- [docs/workflow.md](docs/workflow.md) — правила работы с ветками, PR и задачами
- [docs/deploy.md](docs/deploy.md) — развёртывание на Neon, Render и Vercel
