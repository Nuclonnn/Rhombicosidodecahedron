import { Search, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FacetDivider } from '../components/FacetDivider';
import { ProductCard } from '../components/ProductCard';
import { StyledSelect, type SelectOption } from '../components/StyledSelect';
import { apiFetch } from '../lib/api';
import type { Category, Product } from '../types/shop';
import { pluralModels } from '../utils/productFormat';

type SortOption = 'popular' | 'price_asc' | 'price_desc';

const SORT_OPTIONS: SelectOption<SortOption>[] = [
  { value: 'popular', label: 'По популярности' },
  { value: 'price_asc', label: 'Сначала дешевле' },
  { value: 'price_desc', label: 'Сначала дороже' },
];

const MATERIAL_FILTERS = [
  { code: '', label: 'Все' },
  { code: 'resin_16k', label: '16K' },
  { code: 'pla', label: 'PLA' },
];

const SKELETON_CATEGORY_KEYS = ['c1', 'c2', 'c3', 'c4', 'c5'];
const SKELETON_PRODUCT_KEYS = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'];

const DEFAULT_CATEGORY_TITLES: Record<string, string> = {
  tabletop: 'Настольные игры',
  scifi: 'Видеоигры и sci-fi',
  terrain: 'Террейн и диорамы',
  cosplay: 'Аниме и косплей',
  decor: 'Интерьерный декор',
};

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasLoadedOnceRef = useRef(false);

  const q = searchParams.get('q') ?? '';
  const category = searchParams.get('category') ?? '';
  const material = searchParams.get('material') ?? '';
  const rawSort = searchParams.get('sort');
  const sort: SortOption =
    rawSort === 'price_asc' || rawSort === 'price_desc' ? rawSort : 'popular';

  const [searchDraft, setSearchDraft] = useState(q);

  useEffect(() => {
    setSearchDraft(q);
  }, [q]);

  useEffect(() => {
    let cancelled = false;
    apiFetch<{ categories: Category[] }>('/api/categories')
      .then((data) => {
        if (!cancelled) setCategories(data.categories);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setCategoriesLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const loadProducts = useCallback(() => {
    let cancelled = false;
    if (hasLoadedOnceRef.current) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    const query = new URLSearchParams();
    if (q) query.set('q', q);
    if (category) query.set('category', category);
    if (material) query.set('material', material);
    if (sort !== 'popular') query.set('sort', sort);

    const suffix = query.toString() ? `?${query.toString()}` : '';
    apiFetch<{ products: Product[] }>(`/api/products${suffix}`)
      .then((data) => {
        if (!cancelled) {
          setProducts(data.products);
          hasLoadedOnceRef.current = true;
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Не удалось загрузить каталог');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
          setRefreshing(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [q, category, material, sort]);

  useEffect(() => loadProducts(), [loadProducts]);

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    setSearchParams(next);
  }

  function resetFilters() {
    setSearchDraft('');
    setSearchParams(new URLSearchParams());
  }

  const hasActiveFilters = Boolean(q || category || material || sort !== 'popular');
  const activeCategory = categories.find((cat) => cat.slug === category) ?? null;

  return (
    <main className="overflow-x-clip bg-[#181913] text-[#E1E0C3]">
      {/* Компактный тёмный баннер с диагональным жёлтым клином */}
      <section className="relative overflow-hidden bg-[#181913] py-5 text-[#F5F4EA] sm:py-6">
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <polygon points="1030,0 1440,0 1440,120 1120,160" fill="#FDE844" className="hidden md:block" />
          <polygon points="1120,160 1440,120 1440,160" fill="#C8B72A" className="hidden md:block" />
          <line
            x1="1014"
            y1="0"
            x2="1104"
            y2="160"
            stroke="#8B8A74"
            strokeWidth="1.25"
            vectorEffect="non-scaling-stroke"
            className="hidden md:block"
          />
          <polygon points="0,0 56,0 20,160 0,160" fill="#22241C" className="hidden xl:block" />
          <polygon points="1180,0 1440,0 1440,24 1230,12" fill="#FDE844" className="md:hidden" />
        </svg>

        <div className="relative z-10 mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-h-[40px] min-w-0 flex-1 flex-wrap items-baseline gap-x-4 gap-y-1">
            <h1 className="font-display text-2xl font-bold text-[#F5F4EA] sm:text-3xl">
              {activeCategory
                ? activeCategory.name
                : category
                  ? (DEFAULT_CATEGORY_TITLES[category] ?? 'Каталог моделей')
                  : 'Каталог моделей'}
            </h1>
            <p className="text-xs text-[#B7B69E] sm:text-sm">
              {activeCategory
                ? activeCategory.description
                : 'Без покраски — чистые или в сером грунте Tamiya'}
            </p>
          </div>

          <div className="clip-chamfer-tr-sm inline-flex shrink-0 items-baseline gap-2 border border-[#181913] bg-[#181913] px-4 py-2 text-[#F5F4EA]">
            <span className="font-display text-lg font-bold text-[#FDE844] tabular-nums">
              {loading ? '—' : products.length}
            </span>
            <span className="text-xs font-semibold text-[#E1E0C3]">
              {loading ? 'загрузка' : pluralModels(products.length).replace(/^\d+\s+/, '')}
            </span>
          </div>
        </div>
      </section>

      <FacetDivider variant="dark-to-stone" compact className="z-10" />

      {/* Плотная «инженерная» оливковая полоса фильтров */}
      <section
        aria-label="Фильтры и сортировка"
        className="surface-light relative z-20 bg-[#E1E0C3] py-4 text-[#181913] sm:py-5"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <svg
            viewBox="0 0 1440 180"
            preserveAspectRatio="none"
            className="hidden h-full w-full lg:block"
          >
            <polygon points="0,0 92,0 38,180 0,180" fill="#D5D4B3" />
            <line
              x1="104"
              y1="0"
              x2="50"
              y2="180"
              stroke="#8B8A74"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </div>

        <div className="relative z-10 mx-auto w-full max-w-[1200px] space-y-3 px-4 sm:px-6">
          {/* Верхняя строка: поиск + материал + сортировка + сброс */}
          <div className="flex flex-wrap items-end gap-3">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                updateParam('q', searchDraft.trim());
              }}
              className="flex min-w-[220px] flex-1 flex-col gap-1"
            >
              <label htmlFor="catalog-search" className="text-[11px] font-bold text-[#181913]">
                Поиск по каталогу
              </label>
              <div className="flex">
                <input
                  id="catalog-search"
                  type="search"
                  value={searchDraft}
                  onChange={(event) => {
                    const val = event.target.value;
                    setSearchDraft(val);
                    if (val.trim() === '' && q !== '') {
                      updateParam('q', '');
                    }
                  }}
                  className="min-h-[42px] w-full border border-r-0 border-[#181913] bg-[#F5F4EA] px-3 py-1.5 text-sm text-[#181913]"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 border border-[#181913] bg-[#181913] px-4 py-1.5 text-xs font-bold text-[#FDE844] transition-colors hover:bg-[#22241C]"
                >
                  <Search className="h-3.5 w-3.5" aria-hidden="true" />
                  Найти
                </button>
              </div>
            </form>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-bold text-[#181913]">Материал</span>
              <div
                className="inline-flex divide-x divide-[#181913] border border-[#181913] bg-[#F5F4EA]"
                role="group"
                aria-label="Материал"
              >
                {MATERIAL_FILTERS.map((item) => {
                  const active = material === item.code;
                  return (
                    <button
                      key={item.code || 'all'}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateParam('material', item.code)}
                      className={`min-h-[40px] px-3.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-[#FDE844] text-[#181913]'
                          : 'bg-transparent text-[#181913] hover:bg-[#181913] hover:text-[#F5F4EA]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <StyledSelect
              label="Сортировка"
              tone="light"
              compact
              value={sort}
              options={SORT_OPTIONS}
              onChange={(value) => updateParam('sort', value === 'popular' ? '' : value)}
            />

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-[42px] items-center gap-1.5 border border-[#181913] bg-transparent px-3 py-1.5 text-xs font-bold text-[#181913] transition-colors hover:bg-[#181913] hover:text-[#FDE844]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Сбросить
              </button>
            )}
          </div>

          {/* Нижняя строка: сплошная вкладка-рейка категорий */}
          <div
            role="group"
            aria-label="Направления каталога"
            className="grid grid-cols-2 border-t border-l border-[#181913] bg-[#F5F4EA] sm:grid-cols-3 lg:flex"
          >
            <button
              type="button"
              aria-pressed={category === ''}
              onClick={() => updateParam('category', '')}
              className={`min-h-[40px] border-r border-b border-[#181913] px-3 py-2 text-center text-xs font-bold transition-colors lg:flex-1 ${
                category === ''
                  ? 'bg-[#181913] text-[#FDE844] shadow-[inset_0_-3px_0_0_#FDE844]'
                  : 'text-[#181913] hover:bg-[#181913] hover:text-[#F5F4EA]'
              }`}
            >
              Все направления
            </button>
            {!categoriesLoaded && categories.length === 0
              ? SKELETON_CATEGORY_KEYS.map((key) => (
                  <span
                    key={key}
                    aria-hidden="true"
                    className="min-h-[40px] border-r border-b border-[#181913] bg-[#F5F4EA]/60 lg:flex-1"
                  />
                ))
              : categories.map((cat) => {
                  const active = category === cat.slug;
                  return (
                    <button
                      key={cat.slug}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateParam('category', cat.slug)}
                      className={`min-h-[40px] border-r border-b border-[#181913] px-3 py-2 text-center text-xs font-bold transition-colors lg:flex-1 ${
                        active
                          ? 'bg-[#181913] text-[#FDE844] shadow-[inset_0_-3px_0_0_#FDE844]'
                          : 'text-[#181913] hover:bg-[#181913] hover:text-[#F5F4EA]'
                      }`}
                    >
                      {cat.name}
                    </button>
                  );
                })}
          </div>
        </div>
      </section>

      <FacetDivider variant="stone-to-dark" compact className="z-10" />

      {/* Сетка моделей */}
      <section
        aria-busy={loading || refreshing}
        className="mx-auto min-h-[460px] w-full max-w-[1200px] px-4 pt-6 pb-16 sm:px-6 sm:pt-7 sm:pb-20"
      >
        {loading && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Загружаем модели">
            {SKELETON_PRODUCT_KEYS.map((key) => (
              <div
                key={key}
                aria-hidden="true"
                className="flex flex-col border border-[#8B8A74]/35 bg-[#22241C]"
              >
                <div className="bg-[#181913] p-2.5 pb-0">
                  <div className="clip-chamfer-br aspect-[4/3] w-full bg-[#22241C]" />
                </div>
                <div className="space-y-3 p-5">
                  <div className="h-3 w-24 bg-[#8B8A74]/25" />
                  <div className="h-5 w-3/4 bg-[#8B8A74]/30" />
                  <div className="h-8 w-full bg-[#8B8A74]/15" />
                  <div className="mt-4 flex justify-between border-t border-[#8B8A74]/30 pt-3">
                    <div className="h-5 w-20 bg-[#FDE844]/25" />
                    <div className="h-4 w-16 bg-[#8B8A74]/20" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-4 border-2 border-[#FF7A59] bg-[#311E19] p-5 text-sm text-[#F5F4EA]"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={loadProducts}
              className="clip-chamfer-tr-sm bg-[#FDE844] px-4 py-2 text-xs font-bold text-[#181913] hover:bg-[#C8B72A]"
            >
              Повторить
            </button>
          </div>
        )}

        {!loading && !error && products.length === 0 && (
          <div
            className={`clip-chamfer-lg border border-[#8B8A74] bg-[#22241C] p-8 transition-opacity duration-150 sm:p-10 ${
              refreshing ? 'opacity-60' : 'opacity-100'
            }`}
          >
            <h2 className="font-display text-lg font-bold text-[#F5F4EA]">
              По выбранным параметрам моделей нет
            </h2>
            <p className="mt-2 max-w-md text-sm text-[#B7B69E]">
              Попробуйте изменить запрос, выбрать другое направление или сбросить фильтры.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="clip-chamfer-tr mt-5 bg-[#FDE844] px-5 py-3 text-sm font-bold text-[#181913] hover:bg-[#C8B72A]"
            >
              Сбросить фильтры
            </button>
          </div>
        )}

        {!loading && !error && products.length > 0 && (
          <div
            className={`grid grid-cols-1 gap-5 transition-opacity duration-150 sm:grid-cols-2 lg:grid-cols-3 ${
              refreshing ? 'opacity-60' : 'opacity-100'
            }`}
          >
            {products.map((product, index) => (
              <ProductCard key={product.id} product={product} eager={index < 3} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
