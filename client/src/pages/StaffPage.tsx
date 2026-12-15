import { ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { StaffOrdersTab } from '../components/StaffOrdersTab';
import { StaffRequestsTab } from '../components/StaffRequestsTab';
import { StaffStockTab } from '../components/StaffStockTab';
import { useAuth } from '../context/useAuth';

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
      <main className="staff-theme mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <p className="text-sm text-[#22241C]">Проверяем права доступа...</p>
      </main>
    );
  }

  const isStaff = user?.role === 'manager' || user?.role === 'admin';
  if (!user || !isStaff) {
    return (
      <main className="staff-theme mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <section className="border-2 border-[#181913] bg-[#F5F4EA] p-6 text-[#181913] sm:p-8">
          <div className="flex items-center gap-3">
            <ShieldAlert className="h-6 w-6 text-[#181913]" aria-hidden="true" />
            <h1 className="font-display text-xl font-extrabold">Доступ только для сотрудников</h1>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[#22241C]">
            Панель управления заказами, заявками и каталогом открыта учётным записям с ролью
            Менеджер или Администратор.
          </p>
          <Link
            to="/account"
            className="mt-6 inline-block bg-[#181913] px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#FDE844]"
          >
            Войти в аккаунт
          </Link>
        </section>
      </main>
    );
  }

  const isAdmin = user.role === 'admin';
  const visibleTabs: StaffTab[] = isAdmin
    ? ['orders', 'requests', 'stock', 'catalog']
    : ['orders', 'requests', 'stock'];
  const activeTab: StaffTab = visibleTabs.includes(tab) ? tab : 'orders';

  return (
    <main className="staff-theme mx-auto max-w-6xl px-4 py-10 text-[#181913] sm:px-6 md:py-12">
      <section className="flex flex-wrap items-center justify-between gap-4 border-2 border-[#181913] bg-[#F5F4EA] p-6">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Панель сотрудника</h1>
          <p className="mt-1 text-sm text-[#22241C]">
            {user.name} · {user.email}
          </p>
        </div>
        <span className="border border-[#181913] bg-[#FDE844] px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#181913]">
          {isAdmin ? 'Администратор' : 'Менеджер'}
        </span>
      </section>

      <div
        role="tablist"
        aria-label="Разделы панели сотрудника"
        className="mt-6 flex flex-wrap gap-2 border-b-2 border-[#181913] pb-4"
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
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wider ${
              activeTab === key
                ? 'bg-[#181913] text-[#FDE844]'
                : 'border border-[#181913] bg-[#F5F4EA] text-[#181913]'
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

        {activeTab === 'catalog' && isAdmin && (
          <section className="mt-6 border border-[#8B8A74] bg-[#F5F4EA] p-6 text-sm text-[#22241C]">
            Раздел «{TAB_TITLES.catalog}» готовится к подключению.
          </section>
        )}
      </div>
    </main>
  );
}
