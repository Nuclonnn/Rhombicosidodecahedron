# Локальный запуск и проверки

Инструкция для разработчиков, как поднять проект локально и прогнать все проверки.

## 1. База данных PostgreSQL

Поднимите PostgreSQL через Docker из корня репозитория:

```bash
docker compose up -d
```

Или используйте локальный PostgreSQL 16+, создав пользователя `rhombicosi` и базу `rhombicosi`. Затем последовательно примените SQL-релизы `R1 → R2 → R3` (пароль по умолчанию из `docker-compose.yml` — `rhombicosi_dev_password`):

```bash
PGPASSWORD=rhombicosi_dev_password psql -v ON_ERROR_STOP=1 -h localhost -U rhombicosi -d rhombicosi -f db/R1/001_schema.sql
PGPASSWORD=rhombicosi_dev_password psql -v ON_ERROR_STOP=1 -h localhost -U rhombicosi -d rhombicosi -f db/R1/002_seed.sql
PGPASSWORD=rhombicosi_dev_password psql -v ON_ERROR_STOP=1 -h localhost -U rhombicosi -d rhombicosi -f db/R2/001_migration.sql
PGPASSWORD=rhombicosi_dev_password psql -v ON_ERROR_STOP=1 -h localhost -U rhombicosi -d rhombicosi -f db/R3/001_migration.sql
PGPASSWORD=rhombicosi_dev_password psql -v ON_ERROR_STOP=1 -h localhost -U rhombicosi -d rhombicosi -f db/R4/001_migration.sql
PGPASSWORD=rhombicosi_dev_password psql -v ON_ERROR_STOP=1 -h localhost -U rhombicosi -d rhombicosi -f db/R5/001_migration.sql
```

*(В Windows PowerShell вместо префикса `PGPASSWORD=...` предварительно задайте `$env:PGPASSWORD="rhombicosi_dev_password"`.)*

## 2. Сервер (`server/`)

```bash
cd server
cp .env.example .env
npm install
npm run dev
```

API запустится на `http://localhost:3001` (`GET /api/health`).

## 3. Клиент (`client/`)

```bash
cd client
npm install
npm run dev
```

Витрина откроется на `http://localhost:5173` (запросы `/api/*` автоматически проксируются на `:3001`).

## 4. Тестовые учётные записи (из сидов R2)

Пароль для всех демонстрационных аккаунтов: `demo1234`.
- Покупатель: `customer@demo.ru`
- Менеджер: `manager@demo.ru`
- Администратор: `admin@demo.ru`

## 5. Проверки качества

```bash
# Сервер (интеграционные тесты требуют заполненный server/.env с DATABASE_URL)
cd server && npm run lint && npm run typecheck && npm run test && npm run build

# Клиент
cd client && npm run lint && npm run typecheck && npm run test && npm run build

# UI smoke-тесты Playwright (после сборки client)
cd e2e && npm install && npx playwright install chromium && npm run typecheck && npm run test
```
