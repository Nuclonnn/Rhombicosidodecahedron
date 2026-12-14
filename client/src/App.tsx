import { Link, Route, Routes } from 'react-router-dom';
import { NAV_ROUTES } from './routes';

function PagePlaceholder({ title, description }: { title: string; description: string }) {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-12">
      <section className="border border-[#8B8A74] bg-[#22241C] p-6 sm:p-8">
        <h1 className="break-words text-xl font-bold text-[#F5F4EA] sm:text-3xl">{title}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#E1E0C3]">{description}</p>
      </section>
    </main>
  );
}

export function App() {
  return (
    <div className="min-h-screen bg-[#181913] text-[#F5F4EA]">
      <div className="h-2 w-full bg-[#FDE844]" aria-hidden="true" />
      <header className="border-b border-[#8B8A74]/40 bg-[#181913]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link to="/" className="text-sm font-bold uppercase tracking-wider text-[#FDE844]">
            Ромбоикосододекаэдр
          </Link>
          <nav aria-label="Основная навигация" className="flex flex-wrap gap-4 text-sm">
            {NAV_ROUTES.map((route) => (
              <Link
                key={route.path}
                to={route.path}
                className="text-[#E1E0C3] transition-colors hover:text-[#FDE844]"
              >
                {route.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <Routes>
        <Route
          path="/"
          element={
            <PagePlaceholder
              title="Ромбоикосододекаэдр"
              description="Пермская студия 3D-печати миниатюр, террейна и декора под самостоятельную роспись."
            />
          }
        />
        <Route
          path="/catalog"
          element={
            <PagePlaceholder
              title="Каталог моделей"
              description="Поиск, фильтры по направлениям и материалам, сортировка."
            />
          }
        />
        <Route
          path="/product/:slug"
          element={
            <PagePlaceholder
              title="Карточка модели"
              description="Выбор комплектации, остаток, добавление в корзину и отзывы."
            />
          }
        />
        <Route
          path="/custom"
          element={
            <PagePlaceholder
              title="Печать на заказ"
              description="Отправка файла модели или ссылки на расчёт стоимости печати."
            />
          }
        />
        <Route
          path="/cart"
          element={
            <PagePlaceholder
              title="Корзина и оформление"
              description="Самовывоз с ул. Героев Хасана или курьерская доставка по Перми."
            />
          }
        />
        <Route
          path="/account"
          element={
            <PagePlaceholder
              title="Личный кабинет"
              description="Единый вход и регистрация, история заказов, заявки и избранное."
            />
          }
        />
        <Route
          path="/staff"
          element={
            <PagePlaceholder
              title="Панель сотрудника"
              description="Управление заказами, кастомными заявками и каталогом."
            />
          }
        />
      </Routes>
    </div>
  );
}
