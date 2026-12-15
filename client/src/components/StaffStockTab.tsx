import { useEffect, useState, type FormEvent } from 'react';
import { ApiError, apiFetch } from '../lib/api';
import type { Product } from '../types/shop';
import { formatPriceRub } from '../utils/pricing';

interface StaffProduct extends Product {
  isActive: boolean;
}

export function StaffStockTab() {
  const [products, setProducts] = useState<StaffProduct[]>([]);
  const [stockDrafts, setStockDrafts] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [apiPending, setApiPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [variantError, setVariantError] = useState<{ id: number; message: string } | null>(null);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [savedId, setSavedId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setVariantError(null);
    setApiPending(false);

    apiFetch<{ products: StaffProduct[] }>('/api/staff/products')
      .then((data) => {
        if (cancelled) return;
        setProducts(data.products);
        const nextDrafts: Record<number, string> = {};
        for (const product of data.products) {
          for (const variant of product.variants) {
            nextDrafts[variant.id] = String(variant.stock);
          }
        }
        setStockDrafts(nextDrafts);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 404) {
          setApiPending(true);
          setProducts([]);
          return;
        }
        setError(err instanceof Error ? err.message : 'Не удалось загрузить список остатков');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSaveStock(event: FormEvent<HTMLFormElement>, variantId: number) {
    event.preventDefault();
    const raw = (stockDrafts[variantId] ?? '').trim();
    const parsed = Number(raw);
    if (raw === '' || !Number.isInteger(parsed) || parsed < 0 || parsed > 100_000) {
      setVariantError({
        id: variantId,
        message: 'Остаток должен быть целым числом от 0 до 100 000.',
      });
      return;
    }

    setVariantError(null);
    setSavingId(variantId);
    setSavedId(null);

    try {
      await apiFetch(`/api/staff/variants/${variantId}/stock`, {
        method: 'PATCH',
        body: JSON.stringify({ stock: parsed }),
      });

      setProducts((prev) =>
        prev.map((product) => ({
          ...product,
          variants: product.variants.map((variant) =>
            variant.id === variantId ? { ...variant, stock: parsed } : variant,
          ),
        })),
      );
      setSavedId(variantId);
    } catch (err: unknown) {
      setVariantError({
        id: variantId,
        message: err instanceof Error ? err.message : 'Не удалось обновить остаток',
      });
    } finally {
      setSavingId(null);
    }
  }

  return (
    <section className="mt-6 space-y-5">
      {loading && <p className="text-sm text-[#22241C]">Загружаем остатки моделей...</p>}
      {apiPending && (
        <p className="border-l-4 border-[#181913] bg-[#F5F4EA] p-4 text-sm text-[#22241C]">
          Серверный маршрут <code>/api/staff/products</code> ещё не подключён на бэкенде.
        </p>
      )}
      {error && (
        <p role="alert" className="border-l-4 border-red-700 bg-red-100 p-4 text-sm text-red-900">
          {error}
        </p>
      )}

      {!loading && !apiPending && products.length === 0 && !error && (
        <p className="border border-[#8B8A74] bg-[#F5F4EA] p-6 text-sm text-[#22241C]">
          Товары в каталоге не найдены.
        </p>
      )}

      <div className="space-y-4">
        {products.map((product) => (
          <article
            key={product.id}
            className="border border-[#181913] bg-[#F5F4EA] p-5 text-[#181913]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8B8A74] pb-3">
              <div>
                <h2 className="font-display text-base font-extrabold">{product.title}</h2>
                <p className="mt-0.5 text-xs text-[#22241C]">
                  {product.category.name} · {product.material.name}
                </p>
              </div>
              {!product.isActive && (
                <span className="border border-[#181913] bg-[#E1E0C3] px-2.5 py-1 text-xs font-bold uppercase">
                  Скрыт в каталоге
                </span>
              )}
            </div>

            <div className="mt-4 space-y-3">
              {product.variants.map((variant) => {
                const isSaving = savingId === variant.id;
                return (
                  <div
                    key={variant.id}
                    className="border border-[#8B8A74]/80 bg-[#E1E0C3]/55 p-3.5"
                  >
                    <div className="flex flex-wrap items-end justify-between gap-4">
                      <div>
                        <p className="text-sm font-bold text-[#181913]">{variant.label}</p>
                        <p className="text-xs text-[#22241C]">
                          {formatPriceRub(variant.priceRub)} · Текущий остаток: {variant.stock} шт.
                        </p>
                      </div>

                      <form
                        onSubmit={(event) => void handleSaveStock(event, variant.id)}
                        className="flex flex-wrap items-end gap-3"
                      >
                        <div>
                          <label
                            htmlFor={`stock-${variant.id}`}
                            className="block text-xs font-semibold uppercase tracking-wider text-[#22241C]"
                          >
                            Новый остаток
                          </label>
                          <input
                            id={`stock-${variant.id}`}
                            type="number"
                            min={0}
                            step={1}
                            disabled={isSaving}
                            value={stockDrafts[variant.id] ?? String(variant.stock)}
                            onChange={(event) => {
                              setSavedId((prev) => (prev === variant.id ? null : prev));
                              setVariantError((prev) => (prev?.id === variant.id ? null : prev));
                              setStockDrafts((prev) => ({
                                ...prev,
                                [variant.id]: event.target.value,
                              }));
                            }}
                            className="mt-1 w-28 border border-[#181913] bg-[#F5F4EA] px-3 py-2 text-sm text-[#181913] disabled:opacity-60"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={isSaving}
                          aria-label={`Сохранить остаток для ${product.title} (${variant.label})`}
                          className="bg-[#181913] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#FDE844] hover:bg-[#22241C] disabled:opacity-50"
                        >
                          {isSaving ? 'Сохраняем...' : 'Сохранить'}
                        </button>
                        {savedId === variant.id && (
                          <span role="status" className="text-xs font-semibold text-[#181913]">
                            Обновлено
                          </span>
                        )}
                      </form>
                    </div>
                    {variantError?.id === variant.id && (
                      <p role="alert" className="mt-2 text-xs font-semibold text-red-900">
                        {variantError.message}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
