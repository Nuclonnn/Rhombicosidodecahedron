import { ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FacetDivider } from '../components/FacetDivider';
import { apiFetch } from '../lib/api';
import type { Category } from '../types/shop';

export function HomePage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeSlug, setActiveSlug] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch<{ categories: Category[] }>('/api/categories')
      .then((data) => {
        if (cancelled) return;
        setCategories(data.categories);
        if (data.categories[0]) {
          setActiveSlug(data.categories[0].slug);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Не удалось загрузить направления');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const activeCategory =
    categories.find((cat) => cat.slug === activeSlug) ?? categories[0] ?? null;

  return (
    <main>
      <section className="bg-[#181913] px-4 py-12 sm:px-6 md:py-16">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
          <div>
            <h1 className="font-display break-words text-2xl font-extrabold leading-tight text-[#F5F4EA] sm:text-4xl md:text-5xl">
              Фигурки 16K и PLA под вашу роспись
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#E1E0C3]">
              Пермская мастерская «Ромбоикосододекаэдр» печатает коллекционные миниатюры, террейн,
              косплей-элементы и настольный декор. Отдаём модели чистыми или в ровном сером грунте
              Tamiya — сразу готовыми к покрасу.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/catalog"
                className="chamfer-corner inline-flex items-center gap-2 bg-[#FDE844] px-6 py-3.5 text-sm font-bold uppercase tracking-wider text-[#181913] transition-colors hover:bg-[#C8B72A]"
              >
                Открыть каталог
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/custom"
                className="inline-flex items-center gap-2 border border-[#8B8A74] px-6 py-3.5 text-sm font-bold uppercase tracking-wider text-[#F5F4EA] transition-colors hover:border-[#FDE844] hover:text-[#FDE844]"
              >
                Печать по файлу
              </Link>
            </div>
          </div>

          <div className="border-l-4 border-[#C8B72A] bg-[#FDE844] p-6 text-[#181913] sm:p-8">
            <h2 className="font-display text-lg font-extrabold">Мастерская в Перми</h2>
            <dl className="mt-4 space-y-3 border-t border-[#181913]/20 pt-4 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-[#22241C]">Фотополимер</dt>
                <dd className="font-bold">Elegoo Saturn 4 Ultra 16K</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#22241C]">Крупные модели</dt>
                <dd className="font-bold">Bambu Lab P1S (PLA)</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#22241C]">Самовывоз</dt>
                <dd className="font-bold">ул. Героев Хасана · 0 ₽</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#22241C]">Курьер по Перми</dt>
                <dd className="font-bold">350 ₽</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <FacetDivider topColor="#181913" bottomColor="#E1E0C3" />

      <section aria-labelledby="directions-title" className="bg-[#E1E0C3] px-4 py-14 text-[#181913] sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#181913] pb-5">
            <div>
              <h2 id="directions-title" className="font-display text-2xl font-extrabold sm:text-3xl">
                Направления каталога
              </h2>
              <p className="mt-2 max-w-xl text-sm text-[#22241C]">
                Пять разделов — от миниатюр 32 мм для партий до косплей-масок и настольного декора.
              </p>
            </div>
            <Link
              to="/catalog"
              className="inline-flex items-center gap-2 bg-[#181913] px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#FDE844] hover:bg-[#22241C]"
            >
              Все модели
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {loading && <p className="mt-6 text-sm text-[#22241C]">Загружаем направления...</p>}
          {error && <p className="mt-6 text-sm font-semibold text-red-900">{error}</p>}

          {!loading && !error && categories.length > 0 && (
            <div className="mt-8 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
              <div className="divide-y divide-[#8B8A74] border-b border-[#8B8A74]">
                {categories.map((cat, idx) => {
                  const isActive = activeCategory?.slug === cat.slug;
                  return (
                    <button
                      key={cat.slug}
                      type="button"
                      onMouseEnter={() => setActiveSlug(cat.slug)}
                      onFocus={() => setActiveSlug(cat.slug)}
                      onClick={() => setActiveSlug(cat.slug)}
                      className={`grid w-full grid-cols-[3rem_1fr_auto] items-center gap-4 px-4 py-4 text-left transition-colors ${
                        isActive
                          ? 'bg-[#181913] text-[#F5F4EA]'
                          : 'bg-transparent text-[#181913] hover:bg-[#F5F4EA]/60'
                      }`}
                    >
                      <span
                        className={`font-display text-sm font-bold ${
                          isActive ? 'text-[#FDE844]' : 'text-[#8B8A74]'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="font-display text-sm font-bold sm:text-base">{cat.name}</span>
                      <ArrowRight
                        className={`h-4 w-4 ${isActive ? 'text-[#FDE844]' : 'text-[#22241C]'}`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>

              {activeCategory && (
                <div className="flex flex-col justify-between border-2 border-[#181913] bg-[#F5F4EA] p-6 sm:p-8">
                  <div>
                    <div className="h-2 w-16 bg-[#FDE844]" aria-hidden="true" />
                    <h3 className="font-display mt-5 text-xl font-extrabold text-[#181913]">
                      {activeCategory.name}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[#22241C]">
                      {activeCategory.description}
                    </p>
                  </div>
                  <div className="mt-8 border-t border-[#8B8A74] pt-5">
                    <Link
                      to={`/catalog?category=${activeCategory.slug}`}
                      className="inline-flex items-center gap-2 bg-[#181913] px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#FDE844] hover:bg-[#22241C]"
                    >
                      Смотреть раздел
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
