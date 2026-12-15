import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { StyledSelect, type SelectOption } from '../components/StyledSelect';
import { apiFetch } from '../lib/api';
import type { Category, Product } from '../types/shop';
import { formatPriceRub } from '../utils/pricing';

type SortOption = 'popular' | 'price_asc' | 'price_desc';

const SORT_OPTIONS: SelectOption<SortOption>[] = [
  { value: 'popular', label: 'По популярности' },
  { value: 'price_asc', label: 'Сначала дешевле' },
  { value: 'price_desc', label: 'Сначала дороже' },
];

const MATERIAL_FILTERS = [
  { code: '', label: 'Все материалы' },
  { code: 'resin_16k', label: 'Фотополимер 16K' },
  { code: 'pla', label: 'PLA' },
];

function formatVariantCount(count: number): string {
  const mod100 = count % 100;
  const mod10 = count % 10;
  if (mod100 >= 11 && mod100 <= 14) return `${count} комплектаций`;
  if (mod10 === 1) return `${count} комплектация`;
  if (mod10 >= 2 && mod10 <= 4) return `${count} комплектации`;
  return `${count} комплектаций`;
}

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const query = new URLSearchParams();
    if (q) query.set('q', q);
    if (category) query.set('category', category);
    if (material) query.set('material', material);
    if (sort !== 'popular') query.set('sort', sort);

    const suffix = query.toString() ? `?${query.toString()}` : '';
    apiFetch<{ products: Product[] }>(`/api/products${suffix}`)
      .then((data) => {
        if (!cancelled) setProducts(data.products);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Не удалось загрузить каталог');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [q, category, material, sort]);

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    setSearchParams(next);
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-12">
      <div className="border-b border-[#8B8A74]/50 pb-6">
        <h1 className="font-display text-2xl font-extrabold text-[#F5F4EA] sm:text-4xl">
          Каталог моделей
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#E1E0C3]">
          Все фигурки и элементы террейна отдаются без покраски — чистыми либо в сером грунте
          Tamiya.
        </p>
      </div>

      <section aria-label="Фильтры и сортировка" className="mt-8 space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              updateParam('q', searchDraft.trim());
            }}
            className="flex flex-1 flex-col gap-1.5 sm:max-w-md"
          >
            <label
              htmlFor="catalog-search"
              className="text-xs font-semibold uppercase tracking-wider text-[#E1E0C3]"
            >
              Поиск по названию или описанию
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
                className="w-full border border-[#8B8A74] bg-[#22241C] px-3.5 py-2.5 text-sm text-[#F5F4EA]"
              />
              <button
                type="submit"
                className="bg-[#FDE844] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#181913] hover:bg-[#C8B72A]"
              >
                Найти
              </button>
            </div>
          </form>

          <StyledSelect
            label="Сортировка"
            value={sort}
            options={SORT_OPTIONS}
            onChange={(value) => updateParam('sort', value === 'popular' ? '' : value)}
          />
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Направления каталога">
          <button
            type="button"
            aria-pressed={category === ''}
            onClick={() => updateParam('category', '')}
            className={`border px-3.5 py-2 text-xs font-bold uppercase tracking-wider ${
              category === ''
                ? 'border-[#FDE844] bg-[#FDE844] text-[#181913]'
                : 'border-[#8B8A74] bg-[#22241C] text-[#E1E0C3] hover:border-[#FDE844]'
            }`}
          >
            Все направления
          </button>
          {categories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              aria-pressed={category === cat.slug}
              onClick={() => updateParam('category', cat.slug)}
              className={`border px-3.5 py-2 text-xs font-bold uppercase tracking-wider ${
                category === cat.slug
                  ? 'border-[#FDE844] bg-[#FDE844] text-[#181913]'
                  : 'border-[#8B8A74] bg-[#22241C] text-[#E1E0C3] hover:border-[#FDE844]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Материалы">
          {MATERIAL_FILTERS.map((item) => (
            <button
              key={item.code || 'all'}
              type="button"
              aria-pressed={material === item.code}
              onClick={() => updateParam('material', item.code)}
              className={`border px-3.5 py-1.5 text-xs font-semibold ${
                material === item.code
                  ? 'border-[#E1E0C3] bg-[#E1E0C3] text-[#181913]'
                  : 'border-[#8B8A74]/60 bg-transparent text-[#E1E0C3] hover:border-[#E1E0C3]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      <section className="mt-10">
        {loading && <p className="text-sm text-[#E1E0C3]">Загружаем модели...</p>}
        {error && (
          <p role="alert" className="border border-red-400 bg-red-950/40 p-4 text-sm text-red-200">
            {error}
          </p>
        )}

        {!loading && !error && products.length === 0 && (
          <div className="border border-[#8B8A74] bg-[#22241C] p-8">
            <p className="font-display text-base font-bold text-[#F5F4EA]">
              По выбранным параметрам моделей нет
            </p>
            <button
              type="button"
              onClick={() => setSearchParams(new URLSearchParams())}
              className="mt-4 bg-[#FDE844] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#181913]"
            >
              Сбросить фильтры
            </button>
          </div>
        )}

        {!loading && !error && products.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <Link
                key={product.id}
                to={`/product/${product.slug}`}
                className="group flex flex-col border border-[#8B8A74] bg-[#22241C] transition-colors hover:border-[#FDE844]"
              >
                <div className="relative flex h-44 flex-col justify-between overflow-hidden bg-[#E1E0C3] p-5 text-[#181913]">
                  {product.imageUrl && (
                    <img
                      src={product.imageUrl}
                      alt={product.title}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  )}
                  <div className="relative z-10 flex items-center justify-between gap-2 text-xs font-bold">
                    <span className="border border-[#181913] bg-[#F5F4EA] px-2 py-0.5 uppercase">
                      {product.material.name}
                    </span>
                    <span className="text-[#22241C]">{product.category.name}</span>
                  </div>
                  <p className="relative z-10 font-display text-xs uppercase tracking-wider text-[#22241C]">
                    {formatVariantCount(product.variants.length)}
                  </p>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#F5F4EA] group-hover:text-[#FDE844]">
                      {product.title}
                    </h2>
                    <p className="mt-2 line-clamp-2 text-sm text-[#E1E0C3]">{product.description}</p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-[#8B8A74]/40 pt-4 text-sm">
                    <span className="font-display font-bold text-[#FDE844]">
                      от {formatPriceRub(product.minPriceRub ?? 0)}
                    </span>
                    <span className="text-xs text-[#E1E0C3]">
                      {product.inStock ? 'В наличии' : 'Нет в наличии'}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
