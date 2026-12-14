import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { NAV_ROUTES } from '../routes';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { pathname } = useLocation();
  const isStaffArea = pathname.startsWith('/staff');

  return (
    <div
      className={
        isStaffArea
          ? 'flex min-h-screen flex-col bg-[#E1E0C3] text-[#181913]'
          : 'flex min-h-screen flex-col bg-[#181913] text-[#F5F4EA]'
      }
    >
      <div className="h-2 w-full bg-[#FDE844]" aria-hidden="true" />
      <header
        className={
          isStaffArea
            ? 'border-b border-[#8B8A74] bg-[#F5F4EA]'
            : 'border-b border-[#8B8A74]/40 bg-[#181913]'
        }
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link
            to="/"
            className={
              isStaffArea
                ? 'font-display text-xs font-extrabold uppercase tracking-wider text-[#181913] sm:text-sm'
                : 'font-display text-xs font-extrabold uppercase tracking-wider text-[#FDE844] sm:text-sm'
            }
          >
            Ромбоикосододекаэдр
          </Link>
          <nav aria-label="Основная навигация" className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {NAV_ROUTES.map((route) => {
              const active =
                route.path === '/' ? pathname === '/' : pathname.startsWith(route.path);
              return (
                <Link
                  key={route.path}
                  to={route.path}
                  className={
                    isStaffArea
                      ? active
                        ? 'border-b-2 border-[#181913] pb-0.5 font-semibold text-[#181913]'
                        : 'text-[#22241C] hover:text-[#181913]'
                      : active
                        ? 'border-b-2 border-[#FDE844] pb-0.5 font-semibold text-[#FDE844]'
                        : 'text-[#E1E0C3] transition-colors hover:text-[#FDE844]'
                  }
                >
                  {route.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <div className="flex-1">{children}</div>

      <footer
        className={
          isStaffArea
            ? 'border-t border-[#8B8A74] bg-[#F5F4EA] text-[#22241C]'
            : 'border-t border-[#8B8A74]/40 bg-[#181913] text-[#E1E0C3]'
        }
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="font-display text-xs font-bold uppercase tracking-wider">
              Ромбоикосододекаэдр
            </p>
            <p className="mt-1 text-xs opacity-80">
              Пермь, ул. Героев Хасана · фотополимер 16K и PLA под самостоятельную роспись
            </p>
          </div>
          <p className="text-xs opacity-75">Самовывоз бесплатно · Курьер по Перми 350 ₽</p>
        </div>
      </footer>
    </div>
  );
}
