export interface NavRoute {
  path: string;
  label: string;
}

export const NAV_ROUTES: NavRoute[] = [
  { path: '/', label: 'Главная' },
  { path: '/catalog', label: 'Каталог' },
  { path: '/custom', label: 'На заказ' },
  { path: '/cart', label: 'Корзина' },
  { path: '/account', label: 'Кабинет' },
  { path: '/staff', label: 'Сотрудникам' },
];
