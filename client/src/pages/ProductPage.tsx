import { ArrowLeft, Heart, ShoppingBag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FacetDivider } from '../components/FacetDivider';
import { ProductMedia } from '../components/ProductMedia';
import { ProductReviews } from '../components/ProductReviews';
import { useAuth } from '../context/useAuth';
import { apiFetch } from '../lib/api';
import {
  loadGuestCart,
  loadGuestFavourites,
  saveGuestCart,
  saveGuestFavourites,
  toggleGuestFavourite,
  upsertGuestCartItem,
} from '../lib/guestStorage';
import type { Product } from '../types/shop';
import { formatPriceRub } from '../utils/pricing';

export function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const [product, setProduct] = useState<Product | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [isFavourite, setIsFavourite] = useState(false);
  const [favPending, setFavPending] = useState(false);
  const [cartNotice, setCartNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setCartNotice(null);

    apiFetch<{ product: Product }>(`/api/products/${slug}`)
      .then((data) => {
        if (cancelled) return;
        setProduct(data.product);
        const firstAvailable =
          data.product.variants.find((variant) => variant.stock > 0) ??
          data.product.variants[0] ??
          null;
        setSelectedVariantId(firstAvailable ? firstAvailable.id : null);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Модель не найдена');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (!product) return;
    if (!user) {
      setIsFavourite(loadGuestFavourites().includes(product.id));
      return;
    }

    let cancelled = false;
    apiFetch<{ productIds: number[] }>('/api/favourites')
      .then((data) => {
        if (!cancelled) setIsFavourite(data.productIds.includes(product.id));
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [product, user]);

  const activeVariant =
    product?.variants.find((variant) => variant.id === selectedVariantId) ??
    product?.variants[0] ??
    null;

  function handleAddToCart() {
    if (!activeVariant || activeVariant.stock <= 0) return;
    const before = loadGuestCart();
    const prevQty = before.find((item) => item.variantId === activeVariant.id)?.quantity ?? 0;
    const next = upsertGuestCartItem(before, activeVariant.id, 1, activeVariant.stock);
    const nextQty = next.find((item) => item.variantId === activeVariant.id)?.quantity ?? 0;
    saveGuestCart(next);

    if (nextQty === prevQty) {
      setCartNotice(`В корзине уже максимум (${activeVariant.stock} шт.)`);
    } else {
      setCartNotice(`Добавлено в корзину: ${activeVariant.label}`);
    }
  }

  async function handleToggleFavourite() {
    if (!product || favPending) return;

    if (!user) {
      const next = toggleGuestFavourite(loadGuestFavourites(), product.id);
      saveGuestFavourites(next);
      setIsFavourite(next.includes(product.id));
      return;
    }

    setFavPending(true);
    try {
      if (isFavourite) {
        await apiFetch(`/api/favourites/${product.id}`, { method: 'DELETE' });
        setIsFavourite(false);
      } else {
        await apiFetch(`/api/favourites/${product.id}`, { method: 'POST' });
        setIsFavourite(true);
      }
    } catch {
      // keep current state on network failure
    } finally {
      setFavPending(false);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-[1200px] px-4 py-14 sm:px-6">
        <p className="text-sm text-[#E1E0C3]">Загружаем карточку модели...</p>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="mx-auto w-full max-w-[1200px] px-4 py-14 sm:px-6">
        <div className="clip-chamfer-lg border border-[#8B8A74] bg-[#22241C] p-8 sm:p-10">
          <h1 className="font-display text-xl font-bold text-[#F5F4EA]">
            {error ?? 'Модель не найдена'}
          </h1>
          <Link
            to="/catalog"
            className="clip-chamfer-tr mt-5 inline-flex items-center gap-2 bg-[#FDE844] px-5 py-3 text-sm font-bold text-[#181913] no-underline hover:bg-[#C8B72A]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Вернуться в каталог
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="overflow-x-clip bg-[#181913] text-[#E1E0C3]">
      <section className="relative overflow-hidden bg-[#181913] pt-8 pb-14 sm:pt-10 sm:pb-18">
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 600"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <polygon
            points="0,0 440,0 320,420 0,520"
            fill="#FDE844"
            className="hidden lg:block"
          />
          <polygon
            points="0,520 320,420 260,600 0,600"
            fill="#C8B72A"
            className="hidden lg:block"
          />
          <polyline
            points="456,0 334,434 276,600"
            fill="none"
            stroke="#8B8A74"
            strokeWidth="1.25"
            vectorEffect="non-scaling-stroke"
            className="hidden lg:block"
          />
          <polygon points="0,0 260,0 180,22 0,34" fill="#FDE844" className="lg:hidden" />
        </svg>

        <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <Link
            to="/catalog"
            className="inline-flex min-h-[36px] items-center gap-2 bg-[#181913] px-3 py-1.5 text-xs font-bold text-[#F5F4EA] no-underline transition-colors hover:text-[#FDE844]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Назад в каталог
          </Link>

          <div className="mt-6 grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="relative min-w-0 lg:col-span-6">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-2.5 -bottom-2.5 top-3 left-3 hidden border border-[#181913] sm:block"
              />
              <div className="clip-chamfer-lg relative bg-[#E1E0C3] p-3">
                <div className="relative bg-[#181913]">
                  <ProductMedia product={product} eager chamfered />
                  <span
                    className={`absolute top-3 left-3 px-3 py-1 text-xs font-bold ${
                      activeVariant && activeVariant.stock > 0
                        ? 'bg-[#FDE844] text-[#181913]'
                        : 'border border-[#181913] bg-[#E1E0C3] text-[#181913]'
                    }`}
                  >
                    {activeVariant && activeVariant.stock > 0 ? 'В наличии' : 'Нет в наличии'}
                  </span>
                </div>
                <p className="mt-3 border-t border-[#181913]/20 pt-3 text-xs leading-relaxed text-[#22241C]">
                  Модель отдаётся под самостоятельную роспись: чистый материал или серый грунт Tamiya.
                </p>
              </div>
            </div>

            <div className="relative min-w-0 lg:col-span-6">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-2.5 -bottom-2.5 top-3 left-3 hidden border border-[#8B8A74]/50 sm:block"
              />
              <div className="relative border border-[#8B8A74] bg-[#22241C]">
                <div className="flex h-2 w-full" aria-hidden="true">
                  <span className="h-full flex-1 bg-[#FDE844]" />
                  <span className="h-full w-1/4 bg-[#C8B72A]" />
                </div>

                <div className="flex flex-col justify-between p-6 sm:p-8">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="border border-[#8B8A74] bg-[#181913] px-2.5 py-1 font-semibold text-[#FDE844]">
                        {product.material.name}
                      </span>
                      <span className="bg-[#181913]/70 px-2.5 py-1 text-[#E1E0C3]">
                        {product.category.name}
                      </span>
                    </div>

                    <h1 className="font-display mt-4 text-2xl font-bold text-[#F5F4EA] sm:text-3xl">
                      {product.title}
                    </h1>
                    <p className="mt-3 text-sm leading-relaxed text-[#E1E0C3] sm:text-base">
                      {product.description}
                    </p>

                    <div className="mt-6 border-t border-[#8B8A74]/40 pt-5">
                      <p className="text-xs font-bold text-[#E1E0C3]">Комплектация</p>
                      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                        {product.variants.map((variant) => {
                          const selected = activeVariant?.id === variant.id;
                          return (
                            <button
                              key={variant.id}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => {
                                setSelectedVariantId(variant.id);
                                setCartNotice(null);
                              }}
                              className={`border p-3.5 text-left transition-colors ${
                                selected
                                  ? 'border-[#FDE844] border-l-4 bg-[#181913] text-[#F5F4EA]'
                                  : 'border-[#8B8A74]/70 bg-[#181913]/40 text-[#E1E0C3] hover:border-[#FDE844]'
                              }`}
                            >
                              <div className="text-sm font-bold">{variant.label}</div>
                              <div className="mt-1.5 flex items-center justify-between text-xs tabular-nums">
                                <span className="font-display font-bold text-[#FDE844]">
                                  {formatPriceRub(variant.priceRub)}
                                </span>
                                <span className="text-[#B7B69E]">
                                  {variant.stock > 0 ? `Остаток: ${variant.stock}` : 'Нет в наличии'}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="mt-8 border-t border-[#8B8A74]/40 pt-6">
                    {activeVariant && (
                      <div className="flex flex-wrap items-baseline justify-between gap-4">
                        <span className="font-display text-3xl font-bold text-[#FDE844] tabular-nums">
                          {formatPriceRub(activeVariant.priceRub)}
                        </span>
                        <span className="text-xs text-[#E1E0C3] tabular-nums">
                          {activeVariant.stock > 0
                            ? `В наличии: ${activeVariant.stock} шт.`
                            : 'Сейчас нет в наличии'}
                        </span>
                      </div>
                    )}

                    <div className="mt-5 flex flex-wrap gap-3">
                      <button
                        type="button"
                        disabled={!activeVariant || activeVariant.stock <= 0}
                        onClick={handleAddToCart}
                        className="clip-chamfer-tr inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 bg-[#FDE844] px-6 py-3 text-sm font-bold text-[#181913] transition-colors hover:bg-[#C8B72A] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                        В корзину
                      </button>
                      <button
                        type="button"
                        disabled={favPending}
                        aria-pressed={isFavourite}
                        onClick={() => void handleToggleFavourite()}
                        className={`inline-flex min-h-[48px] items-center gap-2 border px-5 py-3 text-sm font-semibold transition-colors disabled:opacity-50 ${
                          isFavourite
                            ? 'border-[#FDE844] bg-[#181913] text-[#FDE844]'
                            : 'border-[#8B8A74] text-[#F5F4EA] hover:border-[#FDE844]'
                        }`}
                      >
                        <Heart
                          className="h-4 w-4"
                          fill={isFavourite ? 'currentColor' : 'none'}
                          aria-hidden="true"
                        />
                        {isFavourite ? 'В избранном' : 'Избранное'}
                      </button>
                    </div>

                    {cartNotice && (
                      <p
                        role="status"
                        className="mt-4 border-l-4 border-[#FDE844] bg-[#181913] px-4 py-3 text-xs text-[#F5F4EA]"
                      >
                        {cartNotice} ·{' '}
                        <Link to="/cart" className="font-bold text-[#FDE844] underline">
                          Перейти в корзину
                        </Link>
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <FacetDivider variant="dark-fold" />
      <ProductReviews slug={product.slug} />
      <FacetDivider variant="slate-to-dark" />
    </main>
  );
}
