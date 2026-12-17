import { ArrowRight, ChevronDown } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FacetDivider } from '../components/FacetDivider';
import { GalleryReveal } from '../components/GalleryReveal';
import { ProductCard } from '../components/ProductCard';
import { ProductMedia } from '../components/ProductMedia';
import { apiFetch } from '../lib/api';
import type { Category, Product } from '../types/shop';
import { formatPriceRub } from '../utils/pricing';
import { getProductSummary, pluralModels } from '../utils/productFormat';

const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Проверка модели и масштаба',
    text: 'Проверяем толщину тонких элементов и выставляем нужный размер под ваш стол или полку.',
  },
  {
    step: '02',
    title: 'Печать на 16K-смоле или PLA',
    text: 'Подбираем ориентацию детали так, чтобы лицевая сторона оставалась чистой от поддержек.',
  },
  {
    step: '03',
    title: 'Промывка, засветка и зачистка',
    text: 'Смоляные модели промываем и досвечиваем в Elegoo Mercury Plus 2.0, вручную снимаем следы опор.',
  },
  {
    step: '04',
    title: 'Грунт Tamiya и жёсткая упаковка',
    text: 'Если выбрана грунтовка, наносим ровный матовый слой. Перед выдачей укладываем модель в коробку с фиксатором.',
  },
];

const FAQ_ITEMS = [
  {
    question: 'Вы красите фигурки?',
    answer:
      'Нет, мы специализируемся на качественной печати и подготовке под самостоятельную роспись. Модель отдаётся чистой либо в ровном сером грунте Tamiya, готовом под акрил и проливки.',
  },
  {
    question: 'Чем отличается фотополимер 16K от PLA?',
    answer:
      'Фотополимер 16K (Elegoo Saturn 4 Ultra 16K) передаёт мелкий рельеф, черты лица и складки одежды — его используем для миниатюр и детальных фигурок. PLA (Bambu Lab P1S) легче и прочнее на удар, поэтому подходит для террейна, масок и крупного декора.',
  },
  {
    question: 'Можно прислать свой STL-файл?',
    answer:
      'Да, в разделе «На заказ» можно прикрепить файл (.stl, .obj, .3mf, .zip) или оставить ссылку на облачное хранилище. Менеджер оценит стоимость и сроки, а ответ появится в личном кабинете.',
  },
  {
    question: 'Как получить заказ в Перми?',
    answer:
      'Доступен бесплатный самовывоз из мастерской на ул. Героев Хасана или доставка курьером по Перми за 350 ₽.',
  },
  {
    question: 'Нужна ли регистрация для заказа?',
    answer:
      'Нет, заказ и кастомную заявку можно оформить как гость. Если позже войдёте в кабинет с той же почтой, прошлые заказы, заявки и избранное привяжутся автоматически.',
  },
];

export function HomePage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [activeSlug, setActiveSlug] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStorefront = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([
      apiFetch<{ categories: Category[] }>('/api/categories'),
      apiFetch<{ products: Product[] }>('/api/products'),
    ])
      .then(([catData, prodData]) => {
        if (cancelled) return;
        setCategories(catData.categories);
        setAllProducts(prodData.products);
        setActiveSlug((prev) => prev || catData.categories[0]?.slug || '');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Не удалось загрузить витрину');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => loadStorefront(), [loadStorefront]);

  const featured = allProducts.slice(0, 3);
  const activeIndex = Math.max(
    0,
    categories.findIndex((cat) => cat.slug === activeSlug),
  );
  const activeCategory = categories[activeIndex] ?? categories[0] ?? null;
  const activeProducts = activeCategory
    ? allProducts.filter((product) => product.category.slug === activeCategory.slug)
    : [];
  const activeSample =
    activeProducts.find((product) => Boolean(product.imageUrl)) ?? activeProducts[0] ?? null;
  const activeSampleSummary = activeSample ? getProductSummary(activeSample) : null;
  const activeMinPrice =
    activeProducts.length > 0
      ? Math.min(...activeProducts.map((product) => getProductSummary(product).minPriceRub))
      : null;

  return (
    <main className="overflow-x-clip bg-[#181913] text-[#E1E0C3]">
      {/* 1. HERO POSTER */}
      <section
        aria-labelledby="hero-title"
        className="relative overflow-hidden bg-[#181913] pt-10 pb-12 sm:pt-14 sm:pb-16 lg:pt-16 lg:pb-20"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 620"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <polygon
            points="920,0 1440,0 1440,390 1050,510"
            fill="#FDE844"
            className="hidden lg:block"
          />
          <polygon
            points="1050,510 1440,390 1440,565 1135,620"
            fill="#C8B72A"
            className="hidden lg:block"
          />
          <polyline
            points="904,0 1034,524 1118,620"
            fill="none"
            stroke="#8B8A74"
            strokeWidth="1.25"
            vectorEffect="non-scaling-stroke"
            className="hidden lg:block"
          />
          <polygon
            points="1120,0 1440,0 1440,34 1200,18"
            fill="#FDE844"
            className="lg:hidden"
          />
          <polygon
            points="1200,18 1440,34 1440,52 1240,32"
            fill="#C8B72A"
            className="lg:hidden"
          />
        </svg>

        <div className="relative z-10 mx-auto grid w-full max-w-[1200px] items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-8">
          <div className="min-w-0 lg:col-span-7">
            <h1
              id="hero-title"
              className="text-[clamp(2rem,4.9vw,4rem)] leading-[1.0] font-bold text-[#F5F4EA]"
            >
              3D-печатные фигурки под роспись
            </h1>

            <p className="mt-6 max-w-[52ch] text-base leading-relaxed text-[#E1E0C3] sm:text-lg">
              Печатаем миниатюры для настолок, фигурки по играм и аниме, детали косплея и декор.
              Снимаем поддержки, промываем смолу и по выбору покрываем серым грунтом Tamiya.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/catalog"
                className="clip-chamfer-tr inline-flex min-h-[50px] items-center gap-2.5 bg-[#FDE844] px-6 py-3 text-sm font-bold text-[#181913] no-underline transition-colors duration-200 hover:bg-[#C8B72A]"
              >
                Открыть каталог
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/custom"
                className="inline-flex min-h-[50px] items-center gap-2 border border-[#E1E0C3] bg-[#181913] px-6 py-3 text-sm font-semibold text-[#F5F4EA] no-underline transition-colors duration-200 hover:border-[#FDE844] hover:text-[#FDE844]"
              >
                Напечатать свою модель
              </Link>
            </div>

            <ul className="mt-10 grid gap-3 border-t border-[#8B8A74]/60 pt-5 text-sm text-[#E1E0C3] sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-[#8B8A74]/60">
              <li className="sm:pr-4">
                <span className="font-semibold text-[#F5F4EA]">Пермь</span>
                <span className="mt-0.5 block text-xs text-[#B7B69E]">
                  Самовывоз 0 ₽ · курьер 350 ₽
                </span>
              </li>
              <li className="sm:px-4">
                <span className="font-semibold text-[#F5F4EA]">Смола 16K и PLA</span>
                <span className="mt-0.5 block text-xs text-[#B7B69E]">Elegoo и Bambu Lab</span>
              </li>
              <li className="sm:pl-4">
                <span className="font-semibold text-[#F5F4EA]">Грунт Tamiya</span>
                <span className="mt-0.5 block text-xs text-[#B7B69E]">Нанесение по выбору</span>
              </li>
            </ul>
          </div>

          <div className="relative min-w-0 lg:col-span-5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-2.5 -bottom-2.5 top-3 left-3 hidden border border-[#8B8A74] sm:block"
            />
            <div className="clip-chamfer-lg relative bg-[#E1E0C3] p-2.5 sm:p-3">
              <div className="overflow-hidden bg-[#181913]">
                <img
                  src="/assets/hero-workshop.jpg"
                  alt="Две загрунтованные 3D-печатные миниатюры на рабочем столе мастерской рядом с кистями и грунтом"
                  width={1152}
                  height={864}
                  fetchPriority="high"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <FacetDivider variant="dark-to-stone" />

      {/* 2. НАПРАВЛЕНИЯ КАТАЛОГА */}
      <section
        aria-labelledby="directions-title"
        className="surface-light relative overflow-hidden bg-[#E1E0C3] py-14 text-[#181913] sm:py-20"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 520"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
        >
          <polygon points="0,0 115,0 42,520 0,520" fill="#D5D4B3" />
          <line
            x1="128"
            y1="0"
            x2="55"
            y2="520"
            stroke="#8B8A74"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <GalleryReveal>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b-[3px] border-[#181913] pb-5">
              <div>
                <h2
                  id="directions-title"
                  className="text-[clamp(1.65rem,3.2vw,2.65rem)] leading-[1.06] font-semibold text-[#181913]"
                >
                  Направления каталога
                </h2>
                <p className="mt-2 max-w-[60ch] text-sm text-[#181913]/85 sm:text-base">
                  Пять разделов — от миниатюр 32 мм для партий до косплей-масок и настольного
                  декора.
                </p>
              </div>
              <Link
                to="/catalog"
                className="clip-chamfer-tr-sm inline-flex min-h-[44px] items-center gap-2 bg-[#181913] px-5 py-2.5 text-sm font-semibold text-[#FDE844] no-underline transition-colors duration-200 hover:bg-[#FDE844] hover:text-[#181913]"
              >
                Все модели
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            {loading && <p className="py-6 text-sm text-[#22241C]">Загружаем каталог...</p>}

            {error && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-4 border-2 border-[#8F291A] bg-[#F6E7E3] p-5 text-sm text-[#8F291A]"
              >
                <span>{error}</span>
                <button
                  type="button"
                  onClick={loadStorefront}
                  className="border border-[#181913] bg-[#181913] px-4 py-2 text-xs font-bold text-[#FDE844] hover:bg-[#22241C]"
                >
                  Повторить
                </button>
              </div>
            )}

            {!loading && !error && categories.length > 0 && (
              <div className="grid items-start gap-8 lg:grid-cols-12">
                <div className="min-w-0 border-t border-[#181913] lg:col-span-7">
                  {categories.map((cat, index) => {
                    const count = allProducts.filter(
                      (product) => product.category.slug === cat.slug,
                    ).length;
                    const num = String(index + 1).padStart(2, '0');
                    const isActive = activeCategory?.slug === cat.slug;

                    return (
                      <Link
                        key={cat.slug}
                        to={`/catalog?category=${encodeURIComponent(cat.slug)}`}
                        onMouseEnter={() => setActiveSlug(cat.slug)}
                        onFocus={() => setActiveSlug(cat.slug)}
                        className={`group grid min-h-[88px] grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-4 border-b border-[#181913] pr-4 no-underline transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] sm:grid-cols-[68px_minmax(0,1fr)_auto] sm:gap-5 ${
                          isActive
                            ? 'bg-[#181913] text-[#F5F4EA]'
                            : 'bg-transparent text-[#181913] hover:bg-[#181913] hover:text-[#F5F4EA]'
                        }`}
                      >
                        <span
                          className={`font-display flex h-full min-h-[88px] items-center justify-center text-lg font-bold tabular-nums transition-colors duration-300 ${
                            isActive
                              ? 'clip-chamfer-br bg-[#FDE844] text-[#181913]'
                              : 'border-r border-[#181913]/35 bg-[#D5D4B3]/60 text-[#181913] group-hover:bg-[#FDE844] group-hover:text-[#181913]'
                          }`}
                        >
                          {num}
                        </span>

                        <div className="min-w-0 py-4">
                          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                            <h3
                              className={`font-display text-base font-semibold sm:text-lg ${
                                isActive
                                  ? 'text-[#F5F4EA]'
                                  : 'text-[#181913] group-hover:text-[#F5F4EA]'
                              }`}
                            >
                              {cat.name}
                            </h3>
                            <span
                              className={`text-xs font-semibold tabular-nums ${
                                isActive
                                  ? 'text-[#FDE844]'
                                  : 'text-[#474739] group-hover:text-[#FDE844]'
                              }`}
                            >
                              {pluralModels(count)}
                            </span>
                          </div>
                          <p
                            className={`mt-1 text-sm leading-snug ${
                              isActive
                                ? 'text-[#E1E0C3]'
                                : 'text-[#181913]/85 group-hover:text-[#E1E0C3]'
                            }`}
                          >
                            {cat.description}
                          </p>
                        </div>

                        <ArrowRight
                          className={`h-5 w-5 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                            isActive
                              ? 'translate-x-1 text-[#FDE844]'
                              : 'text-[#181913] group-hover:translate-x-1 group-hover:text-[#FDE844]'
                          }`}
                          aria-hidden="true"
                        />
                      </Link>
                    );
                  })}
                </div>

                {activeCategory && (
                  <div className="relative min-w-0 lg:sticky lg:top-24 lg:col-span-5">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-2.5 -bottom-2.5 top-3 left-3 hidden border border-[#181913]/55 sm:block"
                    />
                    <div className="relative overflow-hidden border border-[#181913] bg-[#181913] text-[#E1E0C3]">
                      <div className="flex h-2 w-full" aria-hidden="true">
                        <span className="h-full flex-1 bg-[#FDE844]" />
                        <span className="h-full w-1/3 bg-[#C8B72A]" />
                      </div>

                      <div className="p-5 sm:p-6">
                        <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#8B8A74]/45 pb-3">
                          <span className="font-display text-2xl font-bold text-[#FDE844] tabular-nums">
                            {String(activeIndex + 1).padStart(2, '0')}
                          </span>
                          <span className="bg-[#22241C] px-2.5 py-1 text-xs font-semibold text-[#E1E0C3] tabular-nums">
                            {pluralModels(activeProducts.length)}
                          </span>
                        </div>

                        {activeSample && (
                          <div className="border border-[#8B8A74]/45 bg-[#22241C] p-1.5">
                            <ProductMedia product={activeSample} chamfered />
                          </div>
                        )}

                        <div className="mt-5">
                          <h3 className="font-display text-xl font-semibold text-[#F5F4EA]">
                            {activeCategory.name}
                          </h3>
                          <p className="mt-2 text-sm leading-relaxed text-[#E1E0C3]">
                            {activeCategory.description}
                          </p>

                          {activeSample && activeSampleSummary && activeMinPrice !== null && (
                            <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 border-t border-[#8B8A74]/45 pt-4">
                              <span className="text-xs text-[#B7B69E]">
                                {activeSample.material.name}
                                {activeSampleSummary.scalesLabel
                                  ? ` · ${activeSampleSummary.scalesLabel}`
                                  : ''}
                              </span>
                              <strong className="font-display text-lg font-bold text-[#FDE844] tabular-nums">
                                от {formatPriceRub(activeMinPrice)}
                              </strong>
                            </div>
                          )}

                          <Link
                            to={`/catalog?category=${encodeURIComponent(activeCategory.slug)}`}
                            className="clip-chamfer-tr mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 bg-[#FDE844] px-5 py-3 text-sm font-bold text-[#181913] no-underline transition-colors duration-200 hover:bg-[#C8B72A]"
                          >
                            Смотреть раздел
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </GalleryReveal>
        </div>
      </section>

      <FacetDivider variant="stone-to-dark" />

      {/* 3. ГОТОВЫЕ ФИГУРКИ */}
      {featured.length > 0 && (
        <section aria-labelledby="featured-title" className="bg-[#181913] py-16 sm:py-20">
          <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
            <GalleryReveal>
              <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2
                    id="featured-title"
                    className="text-[clamp(1.65rem,3.2vw,2.65rem)] leading-[1.06] font-semibold text-[#F5F4EA]"
                  >
                    Готовые фигурки
                  </h2>
                  <p className="mt-2 text-sm text-[#B7B69E] sm:text-base">
                    В карточке выбирается масштаб и покрытие — чистая модель или грунт Tamiya.
                  </p>
                </div>
                <Link
                  to="/catalog"
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[#FDE844] no-underline hover:underline"
                >
                  Перейти в каталог
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <FacetDivider variant="dark-rule" className="mb-8" />

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {featured.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </GalleryReveal>
          </div>
        </section>
      )}

      <FacetDivider variant="dark-fold" />

      {/* 4. КАК ГОТОВИМ ФИГУРКУ К ПОКРАСКЕ */}
      <section aria-labelledby="workshop-title" className="bg-[#22241C] py-16 sm:py-20">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <GalleryReveal>
            <div className="mb-10 border-b border-[#8B8A74]/50 pb-6">
              <h2
                id="workshop-title"
                className="text-[clamp(1.65rem,3.2vw,2.65rem)] leading-[1.06] font-semibold text-[#F5F4EA]"
              >
                Как готовим фигурку к покраске
              </h2>
              <p className="mt-2.5 max-w-[68ch] text-sm text-[#E1E0C3] sm:text-base">
                Работаем в Перми на ул. Героев Хасана: печатаем на своих Elegoo и Bambu Lab,
                осматриваем каждую фигурку перед выдачей.
              </p>
            </div>

            <div className="grid gap-8 lg:grid-cols-12">
              <div className="flex flex-col gap-5 lg:col-span-6">
                <div className="surface-yellow relative bg-[#FDE844] text-[#181913]">
                  <div className="p-6 sm:p-7">
                    <p className="text-base leading-relaxed font-medium text-[#181913]">
                      Часто фигурки отдают прямо с платформы принтера — со следами поддержек и
                      недосвеченной смолой. Мы чистим и досвечиваем модель, чтобы её можно было
                      сразу грунтовать и красить.
                    </p>

                    <div className="mt-5 border-t border-[#181913]/30 pt-4">
                      <span className="inline-block bg-[#181913] px-2.5 py-1 text-xs font-bold text-[#FDE844]">
                        Без росписи
                      </span>
                      <p className="mt-2.5 text-sm leading-relaxed text-[#181913]">
                        Мы не раскрашиваем фигурки на заказ — отдаём чистую модель или в сером
                        грунте Tamiya, готовом под акрил и проливки.
                      </p>
                    </div>
                  </div>
                  <div className="h-3 w-full bg-[#C8B72A]" aria-hidden="true" />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="border border-[#8B8A74]/60 border-t-2 border-t-[#FDE844] bg-[#181913] p-5">
                    <h3 className="font-display text-sm font-semibold text-[#F5F4EA]">
                      Фотополимерная смола 16K
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#B7B69E]">
                      Elegoo Saturn 4 Ultra 16K. Подходит для миниатюр и детальных фигурок, где
                      важны черты лица, складки ткани и мелкий рельеф.
                    </p>
                  </div>
                  <div className="border border-[#8B8A74]/60 border-t-2 border-t-[#C8B72A] bg-[#181913] p-5">
                    <h3 className="font-display text-sm font-semibold text-[#F5F4EA]">
                      Матовый пластик PLA
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#B7B69E]">
                      Bambu Lab P1S. Используем для террейна, масок, косплей-деталей и декора —
                      прочнее на удар и легче.
                    </p>
                  </div>
                </div>
              </div>

              <ol className="flex flex-col border border-[#8B8A74]/60 bg-[#181913] lg:col-span-6">
                {PROCESS_STEPS.map((item, idx) => (
                  <li
                    key={item.step}
                    className={`flex items-start gap-4 p-5 sm:p-6 ${
                      idx < PROCESS_STEPS.length - 1
                        ? idx % 2 === 0
                          ? 'border-b border-[#8B8A74]/60'
                          : 'border-b border-dashed border-[#8B8A74]/50'
                        : ''
                    }`}
                  >
                    <span className="font-display shrink-0 text-xl font-bold text-[#FDE844] tabular-nums">
                      {item.step}
                    </span>
                    <div>
                      <h3 className="text-base font-semibold text-[#F5F4EA]">{item.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#B7B69E]">{item.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </GalleryReveal>
        </div>
      </section>

      {/* 5. ПЕЧАТЬ НА ЗАКАЗ */}
      <section aria-labelledby="custom-title" className="bg-[#181913] pt-16 pb-10 sm:pt-20 sm:pb-12">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <GalleryReveal>
            <div className="surface-light clip-chamfer-lg relative bg-[#E1E0C3] text-[#181913]">
              <div className="flex flex-col items-start justify-between gap-6 p-6 sm:p-10 md:flex-row md:items-center">
                <div className="max-w-[58ch]">
                  <h2
                    id="custom-title"
                    className="text-[clamp(1.5rem,3vw,2.35rem)] leading-[1.08] font-semibold text-[#181913]"
                  >
                    Печать по вашей модели или эскизу
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#181913] sm:text-base">
                    Пришлите готовый файл STL, OBJ, 3MF или ссылку — либо описание и референсы, если
                    модель нужно сделать с нуля. Посчитаем цену и срок до запуска печати.
                  </p>
                </div>

                <Link
                  to="/custom"
                  className="clip-chamfer-tr inline-flex min-h-[50px] shrink-0 items-center gap-2.5 bg-[#181913] px-6 py-3 text-sm font-bold text-[#FDE844] no-underline transition-colors duration-200 hover:bg-[#FDE844] hover:text-[#181913]"
                >
                  Заполнить заявку
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              <div className="flex h-2 w-full" aria-hidden="true">
                <span className="h-full w-2/3 bg-[#C8B72A]" />
                <span className="h-full flex-1 bg-[#FDE844]" />
              </div>
            </div>
          </GalleryReveal>
        </div>
      </section>

      {/* 6. ЧАСТЫЕ ВОПРОСЫ */}
      <section aria-labelledby="faq-title" className="bg-[#181913] pt-8 pb-16 sm:pt-12 sm:pb-24">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <GalleryReveal>
            <div className="mb-8 border-b border-[#8B8A74]/50 pb-4">
              <h2
                id="faq-title"
                className="text-[clamp(1.65rem,3.2vw,2.45rem)] leading-[1.08] font-semibold text-[#F5F4EA]"
              >
                Частые вопросы
              </h2>
            </div>

            <div className="border-t border-[#8B8A74]/50">
              {FAQ_ITEMS.map((item) => (
                <details
                  key={item.question}
                  className="faq-details group border-b border-[#8B8A74]/50 bg-[#181913]"
                >
                  <summary className="flex min-h-[56px] cursor-pointer items-center justify-between gap-4 px-2 py-4 text-left text-base font-semibold text-[#F5F4EA] transition-colors duration-200 hover:text-[#FDE844] sm:px-4">
                    <span>{item.question}</span>
                    <ChevronDown
                      className="faq-chevron h-5 w-5 shrink-0 text-[#FDE844] transition-transform duration-200"
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="border-t border-[#8B8A74]/30 bg-[#22241C] px-4 py-5 sm:px-6">
                    <p className="max-w-[70ch] text-sm leading-relaxed text-[#E1E0C3] sm:text-base">
                      {item.answer}
                    </p>
                  </div>
                </details>
              ))}
            </div>
          </GalleryReveal>
        </div>
      </section>
    </main>
  );
}
