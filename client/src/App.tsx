import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AccountPage } from './pages/AccountPage';
import { StaffPage } from './pages/StaffPage';

function PagePlaceholder({ title, description }: { title: string; description: string }) {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-12">
      <section className="border border-[#8B8A74] bg-[#22241C] p-6 sm:p-8">
        <h1 className="font-display break-words text-xl font-bold text-[#F5F4EA] sm:text-3xl">
          {title}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#E1E0C3]">{description}</p>
      </section>
    </main>
  );
}

export function App() {
  return (
    <Layout>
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
        <Route path="/account" element={<AccountPage />} />
        <Route path="/staff" element={<StaffPage />} />
      </Routes>
    </Layout>
  );
}
