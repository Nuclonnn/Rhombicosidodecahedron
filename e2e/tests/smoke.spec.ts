import { expect, test, type Page } from '@playwright/test';

const MOCK_CATEGORIES = [
  {
    id: 1,
    slug: 'tabletop',
    name: 'Настольные игры',
    description: 'Герои, монстры и отряды в масштабе 32–50 мм.',
  },
  {
    id: 2,
    slug: 'scifi',
    name: 'Видеоигры и sci-fi',
    description: 'Мехи, пилоты и техника с чёткими гранями.',
  },
  {
    id: 3,
    slug: 'terrain',
    name: 'Террейн и диорамы',
    description: 'Руины и элементы игрового стола из PLA.',
  },
  {
    id: 4,
    slug: 'cosplay',
    name: 'Аниме и косплей',
    description: 'Маски и атрибутика под самостоятельную роспись.',
  },
  {
    id: 5,
    slug: 'decor',
    name: 'Интерьерный декор',
    description: 'Геометрические формы и подставки.',
  },
];

const MOCK_PRODUCTS = [
  {
    id: 1,
    slug: 'paladin-warden',
    title: 'Страж-паладин Севера',
    description: 'Детализированная миниатюра из фотополимера 16K под самостоятельную роспись.',
    imageUrl: null,
    isActive: true,
    category: { slug: 'tabletop', name: 'Настольные игры' },
    material: { code: 'resin_16k', name: 'Фотополимер 16K' },
    minPriceRub: 890,
    inStock: true,
    variants: [
      {
        id: 101,
        label: '32 мм · чистая',
        scaleMm: 32,
        isPrimed: false,
        priceRub: 890,
        stock: 5,
      },
      {
        id: 102,
        label: '32 мм · в грунте Tamiya',
        scaleMm: 32,
        isPrimed: true,
        priceRub: 1090,
        stock: 3,
      },
    ],
  },
];

async function mockApi(
  page: Page,
  user: { id: number; email: string; name: string; role: 'customer' | 'manager' | 'admin' } | null = null,
) {
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const pathname = url.pathname;

    if (pathname === '/api/auth/me') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ user }),
      });
      return;
    }

    if (pathname === '/api/categories') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ categories: MOCK_CATEGORIES }),
      });
      return;
    }

    if (pathname === '/api/products') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ products: MOCK_PRODUCTS }),
      });
      return;
    }

    if (pathname === '/api/products/paladin-warden') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ product: MOCK_PRODUCTS[0] }),
      });
      return;
    }

    if (pathname === '/api/products/paladin-warden/reviews') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ reviews: [] }),
      });
      return;
    }

    if (pathname === '/api/staff/orders') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ orders: [] }),
      });
      return;
    }

    if (pathname === '/api/staff/custom-requests') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ requests: [] }),
      });
      return;
    }

    if (pathname === '/api/staff/products') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          products: MOCK_PRODUCTS,
          categories: MOCK_CATEGORIES,
          materials: [
            { id: 1, code: 'resin_16k', name: 'Фотополимер 16K' },
            { id: 2, code: 'pla', name: 'Пластик PLA' },
          ],
        }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok: true }),
    });
  });
}

test('главная страница, каталог и карточка модели открываются без ошибок', async ({ page }) => {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];

  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  await mockApi(page);
  await page.goto('/');

  await expect(page.getByRole('link', { name: 'Ромбоикосододекаэдр' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  await page.getByRole('navigation').getByRole('link', { name: 'Каталог' }).click();
  await expect(page).toHaveURL(/\/catalog/);
  await expect(page.getByText('Страж-паладин Севера')).toBeVisible();

  await page.getByRole('link', { name: /Страж-паладин Севера/ }).click();
  await expect(page).toHaveURL(/\/product\/paladin-warden/);
  await expect(page.getByRole('button', { name: 'В корзину' })).toBeVisible();

  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});

test('ссылка на панель сотрудника скрыта для гостя и покупателя и видна сотруднику', async ({
  page,
}) => {
  await mockApi(page, null);
  await page.goto('/');
  await expect(page.locator('a[href="/staff"]')).toHaveCount(0);

  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await mockApi(page, {
    id: 1,
    email: 'customer@demo.ru',
    name: 'Алексей Смирнов',
    role: 'customer',
  });
  await page.goto('/');
  await expect(page.locator('a[href="/staff"]')).toHaveCount(0);

  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await mockApi(page, {
    id: 2,
    email: 'manager@demo.ru',
    name: 'Ольга Менеджер',
    role: 'manager',
  });
  await page.goto('/');
  await expect(page.locator('header a[href="/staff"]')).toBeVisible();
});

test('ключевые маршруты и вкладки /staff рендерятся без нативных select и placeholder', async ({
  page,
}) => {
  await mockApi(page, {
    id: 3,
    email: 'admin@demo.ru',
    name: 'Егор Админ',
    role: 'admin',
  });

  for (const path of ['/', '/catalog', '/product/paladin-warden', '/custom', '/cart', '/account', '/staff']) {
    await page.goto(path);
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('select')).toHaveCount(0);
    await expect(page.locator('[placeholder]')).toHaveCount(0);
  }

  for (const tabLabel of ['Заказы', 'Кастомные заявки', 'Остатки', 'Каталог (админ)']) {
    await page.getByRole('tab', { name: tabLabel }).click();
    await expect(page.locator('select')).toHaveCount(0);
    await expect(page.locator('[placeholder]')).toHaveCount(0);
  }
});

test('нет горизонтального переполнения на 1440px, 820px и 390px', async ({ page }) => {
  await mockApi(page, {
    id: 3,
    email: 'admin@demo.ru',
    name: 'Егор Админ',
    role: 'admin',
  });

  for (const width of [1440, 820, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/', '/catalog', '/product/paladin-warden', '/custom', '/cart', '/account', '/staff']) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, `Горизонтальное переполнение на ${path} при ширине ${width}px`).toBeLessThanOrEqual(
        1,
      );
    }
  }
});
