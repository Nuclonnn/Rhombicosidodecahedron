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
    <main className="relative overflow-hidden bg-[#181913] py-16 text-[#E1E0C3] sm:py-24">
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 420"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <polygon points="1040,0 1440,0 1440,260 1160,420" fill="#FDE844" className="hidden lg:block" />
        <polygon points="1160,420 1440,260 1440,420" fill="#C8B72A" className="hidden lg:block" />
      </svg>

      <div className="relative z-10 mx-auto w-full max-w-3xl px-4 sm:px-6">
        <div className="relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-2.5 -bottom-2.5 top-3 left-3 hidden border border-[#8B8A74]/60 sm:block"
          />
          <section className="relative border border-[#8B8A74] bg-[#22241C]">
            <div className="flex h-2 w-full" aria-hidden="true">
              <span className="h-full flex-1 bg-[#FDE844]" />
              <span className="h-full w-1/3 bg-[#C8B72A]" />
            </div>
            <div className="p-8 sm:p-10">
              <p className="font-display text-4xl font-extrabold text-[#FDE844] sm:text-6xl">404</p>
              <h1 className="font-display mt-3 text-2xl font-bold text-[#F5F4EA] sm:text-3xl">
                Страница не найдена
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#E1E0C3]">
                Проверьте адрес или перейдите в каталог готовых моделей.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to="/catalog"
                  className="clip-chamfer-tr bg-[#FDE844] px-6 py-3 text-sm font-bold text-[#181913] no-underline hover:bg-[#C8B72A]"
                >
                  В каталог
                </Link>
                <Link
                  to="/"
                  className="border border-[#8B8A74] px-6 py-3 text-sm font-semibold text-[#F5F4EA] no-underline hover:border-[#FDE844] hover:text-[#FDE844]"
                >
                  На главную
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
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
