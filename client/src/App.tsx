import { Link, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AccountPage } from './pages/AccountPage';
import { CartPage } from './pages/CartPage';
import { CatalogPage } from './pages/CatalogPage';
import { CustomPage } from './pages/CustomPage';
import { HomePage } from './pages/HomePage';
import { ProductPage } from './pages/ProductPage';
import { StaffPage } from './pages/StaffPage';

function NotFoundPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 md:py-16">
      <section className="border border-[#8B8A74] bg-[#22241C] p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-[#FDE844]">Ошибка 404</p>
        <h1 className="font-display mt-2 text-2xl font-extrabold text-[#F5F4EA] sm:text-3xl">
          Страница не найдена
        </h1>
        <p className="mt-3 text-sm text-[#E1E0C3]">
          Проверьте адрес или перейдите в каталог готовых моделей.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/catalog"
            className="chamfer-corner bg-[#FDE844] px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#181913] hover:bg-[#C8B72A]"
          >
            В каталог
          </Link>
          <Link
            to="/"
            className="border border-[#8B8A74] px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#F5F4EA] hover:border-[#FDE844] hover:text-[#FDE844]"
          >
            На главную
          </Link>
        </div>
      </section>
    </main>
  );
}

export function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/catalog" element={<CatalogPage />} />
        <Route path="/product/:slug" element={<ProductPage />} />
        <Route path="/custom" element={<CustomPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/staff" element={<StaffPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Layout>
  );
}
