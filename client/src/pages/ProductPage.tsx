import { ArrowLeft, Heart, ShoppingBag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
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
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <p className="text-sm text-[#E1E0C3]">Загружаем карточку модели...</p>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="border border-[#8B8A74] bg-[#22241C] p-8">
          <h1 className="font-display text-xl font-bold text-[#F5F4EA]">
            {error ?? 'Модель не найдена'}
          </h1>
          <Link
            to="/catalog"
            className="mt-5 inline-flex items-center gap-2 bg-[#FDE844] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#181913]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Вернуться в каталог
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-12">
      <Link
        to="/catalog"
        className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#E1E0C3] hover:text-[#FDE844]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Каталог
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="relative flex min-h-72 flex-col justify-between overflow-hidden border-2 border-[#8B8A74] bg-[#E1E0C3] p-6 text-[#181913] sm:p-8">
          {product.imageUrl && (
            <img
              src={product.imageUrl}
              alt={product.title}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-xs font-bold uppercase">
            <span className="border border-[#181913] bg-[#F5F4EA] px-2.5 py-1">
              {product.material.name}
            </span>
            <span className="bg-[#E1E0C3]/90 px-2 py-0.5">{product.category.name}</span>
          </div>
          <div className="relative z-10 mt-10 border-t border-[#181913]/20 bg-[#E1E0C3]/90 pt-4 text-sm text-[#22241C]">
            Модель отдаётся под самостоятельную роспись: чистый пластик/смола или серый грунт Tamiya.
          </div>
        </div>

        <div className="flex flex-col justify-between border border-[#8B8A74] bg-[#22241C] p-6 sm:p-8">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-[#F5F4EA] sm:text-3xl">
              {product.title}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#E1E0C3]">{product.description}</p>

            <div className="mt-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#E1E0C3]">
                Комплектация
              </p>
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
                          ? 'border-[#FDE844] bg-[#181913] text-[#F5F4EA]'
                          : 'border-[#8B8A74]/70 bg-transparent text-[#E1E0C3] hover:border-[#FDE844]'
                      }`}
                    >
                      <div className="text-sm font-bold">{variant.label}</div>
                      <div className="mt-1 flex items-center justify-between text-xs">
                        <span className="font-display font-bold text-[#FDE844]">
                          {formatPriceRub(variant.priceRub)}
                        </span>
                        <span className="opacity-80">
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
                <span className="font-display text-2xl font-extrabold text-[#FDE844]">
                  {formatPriceRub(activeVariant.priceRub)}
                </span>
                <span className="text-xs text-[#E1E0C3]">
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
                className="chamfer-corner inline-flex flex-1 items-center justify-center gap-2 bg-[#FDE844] px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-[#181913] hover:bg-[#C8B72A] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                В корзину
              </button>
              <button
                type="button"
                disabled={favPending}
                aria-pressed={isFavourite}
                onClick={() => void handleToggleFavourite()}
                className={`inline-flex items-center gap-2 border px-5 py-3.5 text-xs font-bold uppercase tracking-wider disabled:opacity-50 ${
                  isFavourite
                    ? 'border-[#FDE844] bg-[#FDE844]/15 text-[#FDE844]'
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
                className="mt-4 border-l-4 border-[#FDE844] bg-[#181913] px-4 py-2.5 text-xs text-[#F5F4EA]"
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

      <ProductReviews slug={product.slug} />
    </main>
  );
}
