import { ArrowRight, CheckCircle2, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { FacetDivider } from '../components/FacetDivider';
import { PageBanner } from '../components/PageBanner';
import { ProductMedia } from '../components/ProductMedia';
import { useAuth } from '../context/useAuth';
import { ApiError, apiFetch } from '../lib/api';
import { loadGuestCart, saveGuestCart, type GuestCartItem } from '../lib/guestStorage';
import type { OrderView, Product, ProductVariant } from '../types/shop';
import {
  COURIER_DELIVERY_RUB,
  calculateOrderTotal,
  clampQuantity,
  formatPriceRub,
} from '../utils/pricing';

interface ResolvedCartLine {
  item: GuestCartItem;
  product: Product | null;
  variant: ProductVariant | null;
}

export function CartPage() {
  const { user } = useAuth();
  const prefilledUserIdRef = useRef<number | null>(null);

  const [cartItems, setCartItems] = useState<GuestCartItem[]>(() => loadGuestCart());
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [deliveryMethod, setDeliveryMethod] = useState<'pickup' | 'courier'>('pickup');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [demoPaidConfirmed, setDemoPaidConfirmed] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<OrderView | null>(null);

  const fetchCatalog = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setLoadError(null);
    try {
      const data = await apiFetch<{ products: Product[] }>('/api/products');
      setProducts(data.products);
    } catch (err: unknown) {
      setLoadError(err instanceof Error ? err.message : 'Не удалось загрузить остатки каталога');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchCatalog(false);
  }, [fetchCatalog]);

  useEffect(() => {
    if (!user) {
      prefilledUserIdRef.current = null;
      return;
    }
    if (prefilledUserIdRef.current !== user.id) {
      prefilledUserIdRef.current = user.id;
      setContactEmail((prev) => (prev.trim() ? prev : user.email));
      setCustomerName((prev) => (prev.trim() ? prev : user.name));
    }
  }, [user]);

  const variantLookup = useMemo(() => {
    const map = new Map<number, { product: Product; variant: ProductVariant }>();
    for (const product of products) {
      for (const variant of product.variants) {
        map.set(variant.id, { product, variant });
      }
    }
    return map;
  }, [products]);

  const lines: ResolvedCartLine[] = useMemo(
    () =>
      cartItems.map((item) => {
        const found = variantLookup.get(item.variantId);
        return {
          item,
          product: found?.product ?? null,
          variant: found?.variant ?? null,
        };
      }),
    [cartItems, variantLookup],
  );

  const availablePricedLines = useMemo(
    () =>
      lines
        .filter((line) => line.variant && line.variant.stock > 0)
        .map((line) => ({
          unitPriceRub: line.variant!.priceRub,
          quantity: line.item.quantity,
        })),
    [lines],
  );

  const totals = useMemo(
    () => calculateOrderTotal(availablePricedLines, deliveryMethod),
    [availablePricedLines, deliveryMethod],
  );

  const hasUnavailableLines = lines.some(
    (line) => !line.variant || line.variant.stock <= 0 || line.item.quantity > line.variant.stock,
  );

  function setLineQuantity(variantId: number, nextQuantity: number, maxStock: number) {
    setSubmitError(null);
    const nextItems =
      nextQuantity <= 0 || maxStock <= 0
        ? cartItems.filter((entry) => entry.variantId !== variantId)
        : cartItems.map((entry) =>
            entry.variantId === variantId
              ? { ...entry, quantity: clampQuantity(nextQuantity, maxStock) }
              : entry,
          );

    setCartItems(nextItems);
    saveGuestCart(nextItems);
  }

  function updateQuantity(variantId: number, delta: number, maxStock: number) {
    const current = cartItems.find((entry) => entry.variantId === variantId);
    if (!current) return;
    setLineQuantity(variantId, current.quantity + delta, maxStock);
  }

  function removeLine(variantId: number) {
    setSubmitError(null);
    const nextItems = cartItems.filter((entry) => entry.variantId !== variantId);
    setCartItems(nextItems);
    saveGuestCart(nextItems);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);

    if (cartItems.length === 0) {
      setSubmitError('Корзина пуста.');
      return;
    }

    if (hasUnavailableLines) {
      setSubmitError('Скорректируйте или уберите позиции, которых не хватает на складе.');
      return;
    }

    const trimmedName = customerName.trim();
    const trimmedEmail = contactEmail.trim();
    const trimmedPhone = phone.trim();
    const trimmedAddress = deliveryAddress.trim();

    if (trimmedName.length < 2) {
      setSubmitError('Укажите имя получателя.');
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setSubmitError('Укажите корректную почту.');
      return;
    }
    if (trimmedPhone.length < 6) {
      setSubmitError('Укажите контактный телефон.');
      return;
    }
    if (deliveryMethod === 'courier' && trimmedAddress.length < 5) {
      setSubmitError('Укажите адрес для курьерской доставки по Перми.');
      return;
    }
    if (!demoPaidConfirmed) {
      setSubmitError('Подтвердите демонстрационную оплату перед оформлением заказа.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiFetch<{ order: OrderView }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName: trimmedName,
          contactEmail: trimmedEmail,
          phone: trimmedPhone,
          deliveryMethodCode: deliveryMethod,
          deliveryAddress: deliveryMethod === 'courier' ? trimmedAddress : null,
          items: cartItems.map((item) => ({
            variantId: item.variantId,
            quantity: item.quantity,
          })),
        }),
      });

      setCreatedOrder(data.order);
      setCartItems([]);
      saveGuestCart([]);
      setDemoPaidConfirmed(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: unknown) {
      if (err instanceof ApiError && err.code === 'INSUFFICIENT_STOCK') {
        const available =
          typeof err.details?.available === 'number' ? err.details.available : undefined;
        setSubmitError(
          available !== undefined
            ? `Недостаточно остатка по одной из позиций (доступно: ${available} шт.). Остатки обновлены.`
            : err.message,
        );
        void fetchCatalog(true);
      } else if (err instanceof ApiError && err.code === 'CONFLICT') {
        setSubmitError(err.message);
        void fetchCatalog(true);
      } else {
        setSubmitError(err instanceof Error ? err.message : 'Не удалось оформить заказ');
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (createdOrder) {
    return (
      <main className="overflow-x-clip bg-[#181913] text-[#E1E0C3]">
        <PageBanner
          angle="left"
          title={`Заказ №${createdOrder.id} оформлен`}
          description="Демо-оплата подтверждена, статус заказа — «Принят»."
        />
        <FacetDivider variant="dark-to-slate-left" />
        <section className="bg-[#22241C] py-12 sm:py-16">
          <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
            <div className="relative">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-2.5 -bottom-2.5 top-3 left-3 hidden border border-[#FDE844]/50 sm:block"
              />
              <section
                role="status"
                aria-live="polite"
                className="relative border border-[#FDE844] bg-[#181913] text-[#F5F4EA]"
              >
                <div className="flex h-2 w-full" aria-hidden="true">
                  <span className="h-full flex-1 bg-[#FDE844]" />
                  <span className="h-full w-1/3 bg-[#C8B72A]" />
                </div>
                <div className="p-6 sm:p-8">
                  <div className="flex items-start gap-3">
                    <CheckCircle2
                      className="mt-0.5 h-6 w-6 shrink-0 text-[#FDE844]"
                      aria-hidden="true"
                    />
                    <p className="text-sm leading-relaxed text-[#E1E0C3]">
                      Остатки выбранных комплектаций обновлены. Вы можете следить за сменой статуса
                      в личном кабинете.
                    </p>
                  </div>

                  <ul className="mt-6 space-y-2.5 border-y border-[#8B8A74]/40 py-4 text-sm text-[#E1E0C3]">
                    {createdOrder.items.map((item) => (
                      <li key={item.variantId} className="flex justify-between gap-4">
                        <span>
                          {item.productTitle} ({item.variantLabel}) × {item.quantity}
                        </span>
                        <span className="font-semibold text-[#F5F4EA] tabular-nums">
                          {formatPriceRub(item.unitPriceRub * item.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                    <span className="text-[#B7B69E]">
                      {createdOrder.deliveryMethodCode === 'courier'
                        ? `Курьер по Перми: ${createdOrder.deliveryAddress ?? ''} (+${formatPriceRub(createdOrder.deliveryRub)})`
                        : 'Самовывоз (ул. Героев Хасана, 0 ₽)'}
                    </span>
                    <span className="font-display text-lg font-bold text-[#FDE844] tabular-nums">
                      Итого: {formatPriceRub(createdOrder.totalRub)}
                    </span>
                  </div>

                  <div className="mt-8 flex flex-wrap gap-3">
                    <Link
                      to="/account"
                      className="clip-chamfer-tr bg-[#FDE844] px-6 py-3 text-sm font-bold text-[#181913] no-underline hover:bg-[#C8B72A]"
                    >
                      {user ? 'Открыть историю заказов' : 'Войти и отслеживать заказ'}
                    </Link>
                    <Link
                      to="/catalog"
                      className="border border-[#8B8A74] px-6 py-3 text-sm font-semibold text-[#F5F4EA] no-underline hover:border-[#FDE844] hover:text-[#FDE844]"
                    >
                      Вернуться в каталог
                    </Link>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </section>
        <FacetDivider variant="slate-to-dark" />
      </main>
    );
  }

  return (
    <main className="overflow-x-clip bg-[#181913] text-[#E1E0C3]">
      <PageBanner
        angle="left"
        title="Корзина"
        description="Проверьте комплектации и количество, выберите самовывоз или доставку курьером по Перми."
        aside={
          <div className="flex lg:justify-end">
            <Link
              to="/catalog"
              className="clip-chamfer-tr-sm inline-flex min-h-[46px] items-center gap-2 border border-[#FDE844] bg-[#181913] px-5 py-2.5 text-sm font-semibold text-[#FDE844] no-underline transition-colors hover:bg-[#FDE844] hover:text-[#181913]"
            >
              Продолжить выбор моделей
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        }
      />

      <FacetDivider variant="dark-to-slate-left" />

      <section className="relative overflow-hidden bg-[#22241C] py-10 sm:py-14">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          {loadError && (
            <div
              role="alert"
              className="mb-6 flex flex-wrap items-center justify-between gap-4 border-2 border-[#FF7A59] bg-[#311E19] p-4 text-sm text-[#F5F4EA]"
            >
              <span>{loadError}</span>
              <button
                type="button"
                onClick={() => void fetchCatalog(false)}
                className="clip-chamfer-tr-sm bg-[#FDE844] px-4 py-2 text-xs font-bold text-[#181913] hover:bg-[#C8B72A]"
              >
                Повторить загрузку
              </button>
            </div>
          )}

          {loading && cartItems.length > 0 && (
            <p className="text-sm text-[#E1E0C3]">Проверяем актуальные цены и остатки...</p>
          )}

          {cartItems.length === 0 && (
            <section className="surface-light clip-chamfer-lg relative mx-auto max-w-2xl bg-[#E1E0C3] text-[#181913]">
              <div className="p-8 text-center sm:p-12">
                <ShoppingBag className="mx-auto h-9 w-9 text-[#181913]" aria-hidden="true" />
                <h2 className="font-display mt-4 text-xl font-bold">Корзина пока пуста</h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-[#22241C]">
                  Выберите миниатюры или террейн в каталоге и добавьте нужную комплектацию.
                </p>
                <Link
                  to="/catalog"
                  className="clip-chamfer-tr mt-6 inline-flex min-h-[48px] items-center gap-2 bg-[#181913] px-6 py-3 text-sm font-bold text-[#FDE844] no-underline transition-colors hover:bg-[#FDE844] hover:text-[#181913]"
                >
                  Перейти в каталог
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              <div className="flex h-2 w-full" aria-hidden="true">
                <span className="h-full flex-1 bg-[#FDE844]" />
                <span className="h-full w-1/3 bg-[#C8B72A]" />
              </div>
            </section>
          )}

          {!loading && !(loadError && products.length === 0) && cartItems.length > 0 && (
            <div className="grid items-start gap-8 lg:grid-cols-12">
              <section className="space-y-4 lg:col-span-7">
                {refreshing && (
                  <p className="text-xs text-[#E1E0C3]">Обновляем остатки на складе...</p>
                )}
                {lines.map(({ item, product, variant }) => {
                  const unavailable = !variant || variant.stock <= 0;
                  const exceedsStock = Boolean(variant && item.quantity > variant.stock);
                  const titleText = product?.title ?? `позиция #${item.variantId}`;

                  return (
                    <article
                      key={item.variantId}
                      className="border border-[#8B8A74]/70 bg-[#181913] text-[#F5F4EA]"
                    >
                      <div className="grid gap-4 p-4 sm:grid-cols-[120px_minmax(0,1fr)] sm:p-5">
                        {product ? (
                          <Link to={`/product/${product.slug}`} className="block">
                            <ProductMedia product={product} compact chamfered />
                          </Link>
                        ) : (
                          <div className="flex aspect-[4/3] items-center justify-center bg-[#22241C] text-xs text-[#B7B69E]">
                            Нет фото
                          </div>
                        )}

                        <div className="flex min-w-0 flex-col justify-between gap-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              {product ? (
                                <Link
                                  to={`/product/${product.slug}`}
                                  className="font-display text-base font-semibold text-[#F5F4EA] no-underline hover:text-[#FDE844]"
                                >
                                  {product.title}
                                </Link>
                              ) : (
                                <span className="font-display text-base font-semibold">
                                  Позиция #{item.variantId} (недоступна)
                                </span>
                              )}
                              {variant && (
                                <p className="mt-1 text-xs text-[#B7B69E] tabular-nums">
                                  {variant.label} · {formatPriceRub(variant.priceRub)} за шт. ·
                                  Остаток: {variant.stock}
                                </p>
                              )}
                              {unavailable && (
                                <p className="mt-2 text-xs font-semibold text-[#FF7A59]">
                                  Позиция закончилась или скрыта из каталога — удалите её для
                                  оформления.
                                </p>
                              )}
                              {!unavailable && exceedsStock && variant && (
                                <div className="mt-2 flex flex-wrap items-center gap-3">
                                  <p className="text-xs font-semibold text-[#FDE844]">
                                    В корзине {item.quantity} шт., на складе осталось {variant.stock}{' '}
                                    шт.
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setLineQuantity(item.variantId, variant.stock, variant.stock)
                                    }
                                    className="border border-[#FDE844] px-2.5 py-1 text-xs font-bold text-[#FDE844] hover:bg-[#FDE844] hover:text-[#181913]"
                                  >
                                    Снизить до {variant.stock} шт.
                                  </button>
                                </div>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => removeLine(item.variantId)}
                              aria-label={`Удалить ${titleText} из корзины`}
                              className="inline-flex shrink-0 items-center gap-1.5 border border-[#8B8A74]/60 px-2.5 py-1.5 text-xs text-[#E1E0C3] hover:border-[#FF7A59] hover:text-[#FF7A59]"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span className="sr-only sm:not-sr-only">Удалить</span>
                            </button>
                          </div>

                          {variant && variant.stock > 0 && (
                            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#8B8A74]/35 pt-3">
                              <div className="inline-flex items-center border border-[#8B8A74] bg-[#22241C]">
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(item.variantId, -1, variant.stock)}
                                  aria-label={
                                    item.quantity <= 1
                                      ? `Удалить ${titleText} из корзины`
                                      : `Уменьшить количество для ${titleText}`
                                  }
                                  className="p-2 text-[#F5F4EA] hover:bg-[#181913] hover:text-[#FDE844]"
                                >
                                  <Minus className="h-4 w-4" aria-hidden="true" />
                                </button>
                                <span className="min-w-10 px-3 text-center text-sm font-bold tabular-nums">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  disabled={item.quantity >= variant.stock}
                                  onClick={() => updateQuantity(item.variantId, 1, variant.stock)}
                                  aria-label={`Увеличить количество для ${titleText}`}
                                  className="p-2 text-[#F5F4EA] hover:bg-[#181913] hover:text-[#FDE844] disabled:opacity-40"
                                >
                                  <Plus className="h-4 w-4" aria-hidden="true" />
                                </button>
                              </div>

                              <span className="font-display text-base font-bold text-[#FDE844] tabular-nums">
                                {formatPriceRub(variant.priceRub * item.quantity)}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </section>

              <div className="relative lg:sticky lg:top-24 lg:col-span-5">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-2.5 -bottom-2.5 top-3 left-3 hidden border border-[#FDE844]/60 sm:block"
                />
                <form
                  onSubmit={(event) => void handleSubmit(event)}
                  noValidate
                  className="surface-light relative border-2 border-[#181913] bg-[#E1E0C3] text-[#181913]"
                >
                  <div className="flex h-2 w-full" aria-hidden="true">
                    <span className="h-full flex-1 bg-[#FDE844]" />
                    <span className="h-full w-1/3 bg-[#C8B72A]" />
                  </div>

                  <div className="p-6 sm:p-7">
                    <h2 className="font-display text-lg font-bold text-[#181913]">
                      Оформление заказа
                    </h2>

                    <fieldset className="mt-5">
                      <legend className="text-xs font-bold text-[#181913]">Способ получения</legend>
                      <div className="mt-2.5 grid gap-2.5">
                        <button
                          type="button"
                          aria-pressed={deliveryMethod === 'pickup'}
                          onClick={() => setDeliveryMethod('pickup')}
                          className={`border p-3.5 text-left text-sm transition-colors ${
                            deliveryMethod === 'pickup'
                              ? 'border-[#181913] border-l-4 bg-[#181913] text-[#F5F4EA]'
                              : 'border-[#181913]/60 bg-[#F5F4EA] text-[#181913] hover:border-[#181913]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 font-bold">
                            <span>Самовывоз (ул. Героев Хасана)</span>
                            <span
                              className={
                                deliveryMethod === 'pickup' ? 'text-[#FDE844]' : 'text-[#181913]'
                              }
                            >
                              0 ₽
                            </span>
                          </div>
                        </button>
                        <button
                          type="button"
                          aria-pressed={deliveryMethod === 'courier'}
                          onClick={() => setDeliveryMethod('courier')}
                          className={`border p-3.5 text-left text-sm transition-colors ${
                            deliveryMethod === 'courier'
                              ? 'border-[#181913] border-l-4 bg-[#181913] text-[#F5F4EA]'
                              : 'border-[#181913]/60 bg-[#F5F4EA] text-[#181913] hover:border-[#181913]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 font-bold">
                            <span>Курьер по Перми</span>
                            <span
                              className={
                                deliveryMethod === 'courier' ? 'text-[#FDE844]' : 'text-[#181913]'
                              }
                            >
                              +{formatPriceRub(COURIER_DELIVERY_RUB)}
                            </span>
                          </div>
                        </button>
                      </div>
                    </fieldset>

                    {deliveryMethod === 'courier' && (
                      <div className="mt-4">
                        <label
                          htmlFor="delivery-address"
                          className="block text-xs font-bold text-[#181913]"
                        >
                          Адрес доставки по Перми
                        </label>
                        <input
                          id="delivery-address"
                          type="text"
                          required
                          value={deliveryAddress}
                          onChange={(event) => setDeliveryAddress(event.target.value)}
                          className="mt-1.5 min-h-[42px] w-full border border-[#181913] bg-[#F5F4EA] px-3.5 py-2 text-sm text-[#181913]"
                        />
                      </div>
                    )}

                    <div className="mt-5 space-y-3.5">
                      <div>
                        <label
                          htmlFor="order-name"
                          className="block text-xs font-bold text-[#181913]"
                        >
                          Имя получателя
                        </label>
                        <input
                          id="order-name"
                          type="text"
                          required
                          autoComplete="name"
                          value={customerName}
                          onChange={(event) => setCustomerName(event.target.value)}
                          className="mt-1.5 min-h-[42px] w-full border border-[#181913] bg-[#F5F4EA] px-3.5 py-2 text-sm text-[#181913]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="order-email"
                          className="block text-xs font-bold text-[#181913]"
                        >
                          Электронная почта
                        </label>
                        <input
                          id="order-email"
                          type="email"
                          required
                          autoComplete="email"
                          value={contactEmail}
                          onChange={(event) => setContactEmail(event.target.value)}
                          className="mt-1.5 min-h-[42px] w-full border border-[#181913] bg-[#F5F4EA] px-3.5 py-2 text-sm text-[#181913]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="order-phone"
                          className="block text-xs font-bold text-[#181913]"
                        >
                          Телефон
                        </label>
                        <input
                          id="order-phone"
                          type="tel"
                          required
                          autoComplete="tel"
                          value={phone}
                          onChange={(event) => setPhone(event.target.value)}
                          className="mt-1.5 min-h-[42px] w-full border border-[#181913] bg-[#F5F4EA] px-3.5 py-2 text-sm text-[#181913]"
                        />
                      </div>
                    </div>

                    <div className="mt-6 space-y-2 border-t-2 border-[#181913] pt-4 text-sm tabular-nums">
                      <div className="flex justify-between text-[#22241C]">
                        <span>Товары</span>
                        <span className="font-semibold">{formatPriceRub(totals.subtotalRub)}</span>
                      </div>
                      <div className="flex justify-between text-[#22241C]">
                        <span>Доставка</span>
                        <span className="font-semibold">{formatPriceRub(totals.deliveryRub)}</span>
                      </div>
                      <div className="flex justify-between border-t border-[#181913]/30 pt-2 font-display text-lg font-bold text-[#181913]">
                        <span>Итого</span>
                        <span>{formatPriceRub(totals.totalRub)}</span>
                      </div>
                    </div>

                    <label className="mt-5 flex items-start gap-3 border border-[#181913]/60 bg-[#F5F4EA] p-3.5 text-xs leading-relaxed text-[#181913]">
                      <input
                        type="checkbox"
                        checked={demoPaidConfirmed}
                        onChange={(event) => setDemoPaidConfirmed(event.target.checked)}
                        className="mt-0.5 h-4 w-4"
                      />
                      <span>
                        Подтверждаю демонстрационную оплату заказа (учебный режим — банковское
                        списание не выполняется).
                      </span>
                    </label>

                    {submitError && (
                      <p
                        role="alert"
                        className="mt-4 border border-[#8F291A] bg-[#F6E7E3] p-3 text-xs font-semibold text-[#8F291A]"
                      >
                        {submitError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={submitting || hasUnavailableLines}
                      className="clip-chamfer-tr mt-6 min-h-[48px] w-full bg-[#181913] px-6 py-3.5 text-sm font-bold text-[#FDE844] transition-colors hover:bg-[#FDE844] hover:text-[#181913] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {submitting ? 'Оформляем заказ...' : 'Оформить и оплатить (демо)'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </section>
      <FacetDivider variant="slate-to-dark" />
    </main>
  );
}
