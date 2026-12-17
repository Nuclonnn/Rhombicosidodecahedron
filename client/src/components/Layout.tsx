import { ShoppingBag, SlidersHorizontal, User } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import {
  CART_UPDATED_EVENT,
  GUEST_CART_KEY,
  countCartItems,
  loadGuestCart,
} from '../lib/guestStorage';
import { isStaffRole } from '../routes';

interface LayoutProps {
  children: ReactNode;
}

function BrandMark() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className="shrink-0 text-[#FDE844]"
    >
      <polygon
        points="14,2 24,8 24,20 14,26 4,20 4,8"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <polygon
        points="14,7.5 19.5,11 19.5,17 14,20.5 8.5,17 8.5,11"
        fill="#C8B72A"
        fillOpacity="0.24"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <line x1="14" y1="2" x2="14" y2="7.5" stroke="currentColor" strokeWidth="1.25" />
      <line x1="24" y1="8" x2="19.5" y2="11" stroke="currentColor" strokeWidth="1.25" />
      <line x1="24" y1="20" x2="19.5" y2="17" stroke="currentColor" strokeWidth="1.25" />
      <line x1="14" y1="26" x2="14" y2="20.5" stroke="currentColor" strokeWidth="1.25" />
      <line x1="4" y1="20" x2="8.5" y2="17" stroke="currentColor" strokeWidth="1.25" />
      <line x1="4" y1="8" x2="8.5" y2="11" stroke="currentColor" strokeWidth="1.25" />
    </svg>
  );
}

export function Layout({ children }: LayoutProps) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const contentRef = useRef<HTMLDivElement>(null);
  const [cartCount, setCartCount] = useState(() => countCartItems(loadGuestCart()));

  const isStaffArea = pathname.startsWith('/staff');
  const canSeeStaff = isStaffRole(user?.role);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    function syncCart() {
      setCartCount(countCartItems(loadGuestCart()));
    }
    function handleStorage(event: StorageEvent) {
      if (event.key === null || event.key === GUEST_CART_KEY) {
        syncCart();
      }
    }

    syncCart();
    window.addEventListener(CART_UPDATED_EVENT, syncCart);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(CART_UPDATED_EVENT, syncCart);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap px-2.5 text-sm font-medium no-underline transition-colors duration-200 sm:px-3.5 ${
      isActive
        ? 'clip-chamfer-tr-sm bg-[#FDE844] font-semibold text-[#181913]'
        : 'border-b-2 border-transparent text-[#E1E0C3] hover:border-[#FDE844] hover:text-[#F5F4EA]'
    }`;

  return (
    <div
      className={
        isStaffArea
          ? 'flex min-h-screen flex-col bg-[#E1E0C3] text-[#181913]'
          : 'flex min-h-screen flex-col bg-[#181913] text-[#E1E0C3]'
      }
    >
      <a
        href="#main-content"
        className="skip-link"
        onClick={(event) => {
          event.preventDefault();
          contentRef.current?.focus();
        }}
      >
        Перейти к содержанию
      </a>

      <header className="sticky top-0 z-30 border-b border-[#8B8A74]/50 bg-[#181913] text-[#E1E0C3]">
        <div className="flex h-[3px] w-full" aria-hidden="true">
          <span className="h-full flex-1 bg-[#FDE844]" />
          <span className="h-full w-1/4 bg-[#C8B72A]" />
        </div>

        <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 sm:px-6">
          <Link
            to="/"
            className="inline-flex min-h-[44px] min-w-0 items-center gap-2.5 text-[#F5F4EA] no-underline"
          >
            <BrandMark />
            <span className="font-display truncate text-xs font-semibold tracking-[-0.02em] text-[#F5F4EA] sm:text-sm">
              Ромбоикосододекаэдр
            </span>
          </Link>

          <nav
            aria-label="Основная навигация"
            className="order-3 flex w-full items-center gap-1 overflow-x-auto border-t border-[#8B8A74]/35 pt-1.5 md:order-2 md:w-auto md:border-t-0 md:pt-0"
          >
            <NavLink to="/" end className={navLinkClass}>
              Главная
            </NavLink>
            <NavLink to="/catalog" className={navLinkClass}>
              Каталог
            </NavLink>
            <NavLink to="/custom" className={navLinkClass}>
              На заказ
            </NavLink>
            {canSeeStaff && (
              <NavLink
                to="/staff"
                className={({ isActive }) =>
                  `ml-1 inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap border px-2.5 text-sm font-semibold no-underline transition-colors duration-200 sm:px-3 ${
                    isActive
                      ? 'border-[#E1E0C3] bg-[#E1E0C3] text-[#181913]'
                      : 'border-[#FDE844] bg-[#22241C] text-[#FDE844] hover:bg-[#FDE844] hover:text-[#181913]'
                  }`
                }
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                Панель
              </NavLink>
            )}
          </nav>

          <div className="order-2 flex items-center gap-2 md:order-3">
            <NavLink
              to="/account"
              aria-label={user ? 'Личный кабинет' : 'Аккаунт'}
              className={({ isActive }) =>
                `inline-flex min-h-[44px] items-center gap-2 border px-3 text-sm font-medium no-underline transition-colors duration-200 ${
                  isActive
                    ? 'border-[#FDE844] bg-[#22241C] text-[#FDE844]'
                    : 'border-[#8B8A74] bg-[#22241C] text-[#F5F4EA] hover:border-[#FDE844]'
                }`
              }
            >
              <User className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">{user ? 'Профиль' : 'Аккаунт'}</span>
            </NavLink>

            <NavLink
              to="/cart"
              aria-label={`Корзина, товаров: ${cartCount}`}
              className={({ isActive }) =>
                `clip-chamfer-tr-sm inline-flex min-h-[44px] items-center gap-2 px-3.5 text-sm font-bold text-[#181913] no-underline transition-colors duration-200 ${
                  isActive ? 'bg-[#E1E0C3]' : 'bg-[#FDE844] hover:bg-[#C8B72A]'
                }`
              }
            >
              <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">Корзина</span>
              <span
                aria-hidden="true"
                className={`inline-flex min-w-[24px] items-center justify-center px-1.5 py-0.5 text-xs font-bold tabular-nums ${
                  cartCount > 0
                    ? 'bg-[#181913] text-[#FDE844]'
                    : 'border border-[#181913]/40 bg-[#181913]/10 text-[#181913]'
                }`}
              >
                {cartCount}
              </span>
            </NavLink>
          </div>
        </div>
      </header>

      <div id="main-content" ref={contentRef} tabIndex={-1} className="w-full flex-1 outline-none">
        {children}
      </div>

      <footer className="border-t border-[#8B8A74]/50 bg-[#181913] text-[#E1E0C3]">
        <div className="flex h-[2px] w-full" aria-hidden="true">
          <span className="h-full w-1/3 bg-[#FDE844]" />
          <span className="h-full w-1/6 bg-[#C8B72A]" />
          <span className="h-full flex-1 bg-[#8B8A74]/40" />
        </div>

        <div className="mx-auto grid w-full max-w-[1200px] gap-8 px-4 py-12 sm:px-6 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="inline-flex items-center gap-2.5 text-[#F5F4EA]">
              <BrandMark />
              <span className="font-display text-sm font-semibold">Ромбоикосододекаэдр</span>
            </div>
            <p className="mt-4 max-w-[44ch] text-sm leading-relaxed text-[#B7B69E]">
              Пермская мастерская 3D-печати: коллекционные миниатюры, фигурки и террейн под
              самостоятельную роспись, плюс печать по вашим моделям.
            </p>
          </div>

          <div className="flex flex-col text-sm md:col-span-3">
            <Link
              to="/catalog"
              className="inline-flex min-h-[40px] w-fit items-center font-medium text-[#E1E0C3] no-underline transition-colors hover:text-[#FDE844]"
            >
              Все модели
            </Link>
            <Link
              to="/custom"
              className="inline-flex min-h-[40px] w-fit items-center font-medium text-[#E1E0C3] no-underline transition-colors hover:text-[#FDE844]"
            >
              Печать на заказ
            </Link>
            <Link
              to="/account"
              className="inline-flex min-h-[40px] w-fit items-center font-medium text-[#E1E0C3] no-underline transition-colors hover:text-[#FDE844]"
            >
              Личный кабинет
            </Link>
            <Link
              to="/cart"
              className="inline-flex min-h-[40px] w-fit items-center font-medium text-[#E1E0C3] no-underline transition-colors hover:text-[#FDE844]"
            >
              Корзина
            </Link>
            {canSeeStaff && (
              <Link
                to="/staff"
                className="inline-flex min-h-[40px] w-fit items-center font-medium text-[#FDE844] no-underline transition-colors hover:underline"
              >
                Панель сотрудника
              </Link>
            )}
          </div>

          <div className="flex flex-col justify-between gap-4 text-sm md:col-span-4">
            <div className="space-y-1.5">
              <p className="font-semibold text-[#F5F4EA]">Пермь, ул. Героев Хасана</p>
              <p className="text-[#B7B69E]">
                Самовывоз бесплатно · Курьер по Перми 350 ₽
              </p>
              <p className="text-[#B7B69E]">
                Elegoo Saturn 4 Ultra 16K · Bambu Lab P1S · грунт Tamiya
              </p>
            </div>
            <p className="text-xs text-[#B7B69E]">
              Модели поставляются без покраски — чистыми или в сером грунте.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
