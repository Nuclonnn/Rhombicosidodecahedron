import type { UserRole } from './types/shop';

export interface NavRoute {
  path: string;
  label: string;
  staffOnly?: boolean;
}

export const NAV_ROUTES: NavRoute[] = [
  { path: '/', label: 'Главная' },
  { path: '/catalog', label: 'Каталог' },
  { path: '/custom', label: 'На заказ' },
  { path: '/cart', label: 'Корзина' },
  { path: '/account', label: 'Кабинет' },
  { path: '/staff', label: 'Сотрудникам', staffOnly: true },
];

export function isStaffRole(role: UserRole | undefined): boolean {
  return role === 'manager' || role === 'admin';
}

export function getVisibleNavRoutes(role?: UserRole): NavRoute[] {
  const canSeeStaff = isStaffRole(role);
  return NAV_ROUTES.filter((route) => !route.staffOnly || canSeeStaff);
}
