# Развёртывание проекта

Схема бесплатного облачного развёртывания для учебной защиты:

- **PostgreSQL:** Neon (`neon.tech`, PostgreSQL 16).
- **Бэкенд (`server/`):** Render Web Service.
- **Фронтенд (`client/`):** Vercel.

## 1. База данных (Neon)

1. Создайте проект в Neon и скопируйте **Direct connection** строку подключения `DATABASE_URL` (с `sslmode=require`, без `-pooler`, чтобы корректно работали `psql`-миграции и транзакции Prisma с `$executeRaw`).
2. Последовательно примените три SQL-релиза из корня репозитория:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/R1/001_schema.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/R1/002_seed.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/R2/001_migration.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/R3/001_migration.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/R4/001_migration.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/R5/001_migration.sql
```

3. Не запускайте `prisma db push` поверх базы: схема, `CHECK`-ограничения и представление `v_product_reviews` ведутся в `db/R1..R3/`.

## 2. Сервер (Render)

1. Создайте **Web Service**, подключите репозиторий `Nuclonnn/Rhombicosidodecahedron`:
   - **Root Directory:** `server`
   - **Build Command:** `npm ci --include=dev && npm run build` (флаг `--include=dev` обязателен, потому что `NODE_ENV=production` иначе пропустит `prisma` и `typescript` из `devDependencies`)
   - **Start Command:** `npm run start`
2. Задайте переменные окружения в настройках Render:
   - `NODE_ENV=production`
   - `DATABASE_URL` — Direct-строка подключения Neon
   - `JWT_SECRET` — случайная строка длиной от 32 символов
   - `CLIENT_ORIGIN` — URL опубликованного фронтенда на Vercel (`https://<ваш-проект>.vercel.app`, без слеша в конце)
3. Проверьте доступность: `GET https://<ваш-сервис>.onrender.com/api/health` должен вернуть `{"status":"ok"}`.
4. (Необязательно) Если хотите пересобирать бэкенд только после зелёного CI, отключите **Auto-Deploy** в настройках Render, скопируйте **Deploy Hook URL** и добавьте его в секреты GitHub репозитория под именем `RENDER_DEPLOY_HOOK_URL`.

## 3. Клиент (Vercel)

1. Импортируйте репозиторий в Vercel и выберите:
   - **Root Directory:** `client`
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
2. Чтобы `HttpOnly` cookie сессии (`SameSite=Lax`) работали на одном домене без блокировки сторонних cookie, добавьте перед SPA-правилом в `client/vercel.json` проксирование `/api`:

```json
{
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": "https://<ваш-сервис>.onrender.com/api/:path*"
    },
    {
      "source": "/((?!api/).*)",
      "destination": "/index.html"
    }
  ]
}
```

После обновления `client/vercel.json` сделайте коммит в `main` — Vercel пересоберёт витрину автоматически.

## 4. Ограничения бесплатных тарифов (важно для защиты)

- **Холодный старт Render Free:** после 15 минут простоя сервис засыпает и просыпается 30–60 секунд (прокси Vercel может вернуть `504` на первом запросе). За 1–2 минуты до демонстрации откройте `https://<ваш-сервис>.onrender.com/api/health`.
- **Эфемерный диск Render Free:** загруженные в `server/uploads/` файлы удаляются при перезапуске или пересборке контейнера; для надёжного показа на защите удобно прикладывать внешнюю ссылку на файл.
- **Лимит тела запроса Vercel Hobby:** через rewrite-прокси Vercel проходят файлы до **4.5 МБ** (локально сервер принимает до 20 МБ); для более тяжёлых моделей в облачной версии используйте поле внешней ссылки.
