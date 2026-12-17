import { ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FacetDivider } from '../components/FacetDivider';
import { StaffCatalogTab } from '../components/StaffCatalogTab';
import { StaffOrdersTab } from '../components/StaffOrdersTab';
import { StaffRequestsTab } from '../components/StaffRequestsTab';
import { StaffStockTab } from '../components/StaffStockTab';
import { useAuth } from '../context/useAuth';
import { isStaffRole } from '../routes';

type StaffTab = 'orders' | 'requests' | 'stock' | 'catalog';

const TAB_TITLES: Record<StaffTab, string> = {
  orders: 'Заказы',
  requests: 'Кастомные заявки',
  stock: 'Остатки',
  catalog: 'Каталог (админ)',
};

export function StaffPage() {
  const { user, loading } = useAuth();
  const [tab, setTab] = useState<StaffTab>('orders');

  if (loading) {
    return (
      <main className="staff-theme mx-auto w-full max-w-[1200px] px-4 py-14 sm:px-6">
        <p className="text-sm text-[#22241C]">Проверяем права доступа...</p>
      </main>
    );
  }

  if (!user || !isStaffRole(user.role)) {
    return (
      <main className="staff-theme mx-auto w-full max-w-3xl px-4 py-14 sm:px-6">
        <div className="relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-2.5 -bottom-2.5 top-3 left-3 hidden border border-[#181913]/45 sm:block"
          />
          <section className="relative border-2 border-[#181913] bg-[#F5F4EA] text-[#181913]">
            <div className="flex h-2 w-full" aria-hidden="true">
              <span className="h-full w-1/3 bg-[#181913]" />
              <span className="h-full w-16 bg-[#C8B72A]" />
              <span className="h-full flex-1 bg-[#8B8A74]/40" />
            </div>
            <div className="p-6 sm:p-8">
              <div className="flex items-center gap-3">
                <ShieldAlert className="h-6 w-6 shrink-0 text-[#181913]" aria-hidden="true" />
                <h1 className="font-display text-xl font-bold">Доступ только для сотрудников</h1>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#22241C]">
                Панель управления заказами, заявками и каталогом открыта учётным записям с ролью
                Менеджер или Администратор.
              </p>
              <Link
                to="/account"
                className="clip-chamfer-tr-sm mt-6 inline-block bg-[#181913] px-5 py-3 text-sm font-bold text-[#FDE844] no-underline hover:bg-[#22241C]"
              >
                Войти в аккаунт
              </Link>
            </div>
          </section>
        </div>
      </main>
    );
  }

  const isAdmin = user.role === 'admin';
  const visibleTabs: StaffTab[] = isAdmin
    ? ['orders', 'requests', 'stock', 'catalog']
    : ['orders', 'requests', 'stock'];
  const activeTab: StaffTab = visibleTabs.includes(tab) ? tab : 'orders';

  return (
    <main className="staff-theme overflow-x-clip bg-[#E1E0C3] text-[#181913]">
      <section className="relative overflow-hidden border-b border-[#8B8A74] bg-[#F5F4EA] py-8 sm:py-10">
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 200"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
        >
          <polygon points="1180,0 1440,0 1440,200 1260,200" fill="#E1E0C3" />
          <line
            x1="1166"
            y1="0"
            x2="1246"
            y2="200"
            stroke="#8B8A74"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#181913] sm:text-3xl">
                Панель сотрудника
              </h1>
              <p className="mt-1.5 text-sm text-[#22241C]">
                {user.name} · {user.email}
              </p>
            </div>
            <span className="clip-chamfer-tr-sm border border-[#181913] bg-[#FDE844] px-4 py-2 text-xs font-bold text-[#181913]">
              {isAdmin ? 'Администратор' : 'Менеджер'}
            </span>
          </div>
          <FacetDivider variant="staff-rule" className="mt-6" />
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 sm:py-10">
        <div
          role="tablist"
          aria-label="Разделы панели сотрудника"
          className="flex flex-wrap gap-2 border-b-2 border-[#181913]/30 pb-4"
        >
          {visibleTabs.map((key) => (
            <button
              key={key}
              id={`staff-tab-${key}`}
              type="button"
              role="tab"
              aria-selected={activeTab === key}
              aria-controls={`staff-panel-${key}`}
              onClick={() => setTab(key)}
              className={`min-h-[40px] px-4 py-2 text-sm font-bold transition-colors ${
                activeTab === key
                  ? 'clip-chamfer-tr-sm bg-[#181913] text-[#FDE844]'
                  : 'border border-[#181913] bg-[#F5F4EA] text-[#181913] hover:bg-[#181913] hover:text-[#F5F4EA]'
              }`}
            >
              {TAB_TITLES[key]}
            </button>
          ))}
        </div>

        <div id={`staff-panel-${activeTab}`} role="tabpanel" aria-labelledby={`staff-tab-${activeTab}`}>
          {activeTab === 'orders' && <StaffOrdersTab />}
          {activeTab === 'requests' && <StaffRequestsTab />}
          {activeTab === 'stock' && <StaffStockTab />}
          {activeTab === 'catalog' && isAdmin && <StaffCatalogTab />}
        </div>
      </div>
    </main>
  );
}
