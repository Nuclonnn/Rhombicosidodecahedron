import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { FacetDivider } from '../components/FacetDivider';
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
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 md:py-12">
        <section
          role="status"
          aria-live="polite"
          className="border-2 border-[#FDE844] bg-[#22241C] p-6 text-[#F5F4EA] sm:p-8"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#FDE844]" aria-hidden="true" />
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#FDE844]">
                Демо-оплата подтверждена · Статус: Принят
              </p>
              <h1 className="font-display mt-2 text-2xl font-extrabold sm:text-3xl">
                Заказ №{createdOrder.id} оформлен
              </h1>
            </div>
          </div>

          <ul className="mt-6 space-y-2 border-y border-[#8B8A74]/40 py-4 text-sm text-[#E1E0C3]">
            {createdOrder.items.map((item) => (
              <li key={item.variantId} className="flex justify-between gap-4">
                <span>
                  {item.productTitle} ({item.variantLabel}) × {item.quantity}
                </span>
                <span className="font-semibold text-[#F5F4EA]">
                  {formatPriceRub(item.unitPriceRub * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
            <span className="text-[#E1E0C3]">
              {createdOrder.deliveryMethodCode === 'courier'
                ? `Курьер по Перми: ${createdOrder.deliveryAddress ?? ''} (+${formatPriceRub(createdOrder.deliveryRub)})`
                : 'Самовывоз (ул. Героев Хасана, 0 ₽)'}
            </span>
            <span className="font-display text-lg font-extrabold text-[#FDE844]">
              Итого: {formatPriceRub(createdOrder.totalRub)}
            </span>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/account"
              className="chamfer-corner bg-[#FDE844] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#181913] hover:bg-[#C8B72A]"
            >
              {user ? 'Открыть историю заказов' : 'Войти и отслеживать заказ'}
            </Link>
            <Link
              to="/catalog"
              className="border border-[#8B8A74] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#F5F4EA] hover:border-[#FDE844] hover:text-[#FDE844]"
            >
              Вернуться в каталог
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#FDE844]">Оформление</p>
          <h1 className="font-display mt-2 text-2xl font-extrabold text-[#F5F4EA] sm:text-4xl">
            Корзина
          </h1>
        </div>
        <Link
          to="/catalog"
          className="text-xs font-bold uppercase tracking-wider text-[#E1E0C3] hover:text-[#FDE844]"
        >
          Продолжить выбор моделей →
        </Link>
      </div>

      <div className="my-6">
        <FacetDivider topColor="#181913" bottomColor="#181913" accentColor="#FDE844" flip />
      </div>

      {loadError && (
        <div
          role="alert"
          className="mb-6 flex flex-wrap items-center justify-between gap-4 border border-red-400 bg-red-950/40 p-4 text-sm text-red-200"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => void fetchCatalog(false)}
            className="border border-red-300 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-red-100 hover:bg-red-900/50"
          >
            Повторить загрузку
          </button>
        </div>
      )}

      {loading && cartItems.length > 0 && (
        <p className="text-sm text-[#E1E0C3]">Проверяем актуальные цены и остатки...</p>
      )}

      {cartItems.length === 0 && (
        <section className="border border-[#8B8A74] bg-[#22241C] p-8 text-center">
          <ShoppingBag className="mx-auto h-8 w-8 text-[#FDE844]" aria-hidden="true" />
          <h2 className="font-display mt-4 text-lg font-bold text-[#F5F4EA]">Корзина пока пуста</h2>
          <p className="mt-2 text-sm text-[#E1E0C3]">
            Выберите миниатюры или террейн в каталоге и добавьте нужную комплектацию.
          </p>
          <Link
            to="/catalog"
            className="chamfer-corner mt-6 inline-block bg-[#FDE844] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#181913] hover:bg-[#C8B72A]"
          >
            Перейти в каталог
          </Link>
        </section>
      )}

      {!loading && !(loadError && products.length === 0) && cartItems.length > 0 && (
        <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <section className="space-y-4">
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
                  className="border border-[#8B8A74] bg-[#22241C] p-5 text-[#F5F4EA]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      {product ? (
                        <Link
                          to={`/product/${product.slug}`}
                          className="font-display text-base font-bold hover:text-[#FDE844]"
                        >
                          {product.title}
                        </Link>
                      ) : (
                        <span className="font-display text-base font-bold">
                          Позиция #{item.variantId} (недоступна)
                        </span>
                      )}
                      {variant && (
                        <p className="mt-1 text-xs text-[#E1E0C3]">
                          {variant.label} · {formatPriceRub(variant.priceRub)} за шт. · Остаток:{' '}
                          {variant.stock}
                        </p>
                      )}
                      {unavailable && (
                        <p className="mt-2 text-xs font-semibold text-red-300">
                          Позиция закончилась или скрыта из каталога — удалите её для оформления.
                        </p>
                      )}
                      {!unavailable && exceedsStock && variant && (
                        <div className="mt-2 flex flex-wrap items-center gap-3">
                          <p className="text-xs font-semibold text-[#FDE844]">
                            В корзине {item.quantity} шт., но на складе осталось {variant.stock} шт.
                          </p>
                          <button
                            type="button"
                            onClick={() => setLineQuantity(item.variantId, variant.stock, variant.stock)}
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
                      className="inline-flex items-center gap-1.5 border border-[#8B8A74]/70 px-3 py-1.5 text-xs text-[#E1E0C3] hover:border-red-400 hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Удалить
                    </button>
                  </div>

                  {variant && variant.stock > 0 && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#8B8A74]/40 pt-4">
                      <div className="inline-flex items-center border border-[#8B8A74]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.variantId, -1, variant.stock)}
                          aria-label={
                            item.quantity <= 1
                              ? `Удалить ${titleText} из корзины`
                              : `Уменьшить количество для ${titleText}`
                          }
                          className="p-2.5 text-[#F5F4EA] hover:bg-[#181913] hover:text-[#FDE844]"
                        >
                          <Minus className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <span className="min-w-10 px-3 text-center text-sm font-bold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= variant.stock}
                          onClick={() => updateQuantity(item.variantId, 1, variant.stock)}
                          aria-label={`Увеличить количество для ${titleText}`}
                          className="p-2.5 text-[#F5F4EA] hover:bg-[#181913] hover:text-[#FDE844] disabled:opacity-40"
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>

                      <span className="font-display text-base font-extrabold text-[#FDE844]">
                        {formatPriceRub(variant.priceRub * item.quantity)}
                      </span>
                    </div>
                  )}
                </article>
              );
            })}
          </section>

          <form
            onSubmit={(event) => void handleSubmit(event)}
            noValidate
            className="border border-[#8B8A74] bg-[#22241C] p-6"
          >
            <h2 className="font-display text-lg font-extrabold text-[#F5F4EA]">
              Оформление заказа
            </h2>

            <fieldset className="mt-5">
              <legend className="text-xs font-semibold uppercase tracking-wider text-[#E1E0C3]">
                Способ получения
              </legend>
              <div className="mt-2.5 grid gap-2.5">
                <button
                  type="button"
                  aria-pressed={deliveryMethod === 'pickup'}
                  onClick={() => setDeliveryMethod('pickup')}
                  className={`border p-3.5 text-left text-sm ${
                    deliveryMethod === 'pickup'
                      ? 'border-[#FDE844] bg-[#181913] text-[#F5F4EA]'
                      : 'border-[#8B8A74] text-[#E1E0C3] hover:border-[#FDE844]'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold">
                    <span>Самовывоз (ул. Героев Хасана)</span>
                    <span className="text-[#FDE844]">0 ₽</span>
                  </div>
                </button>
                <button
                  type="button"
                  aria-pressed={deliveryMethod === 'courier'}
                  onClick={() => setDeliveryMethod('courier')}
                  className={`border p-3.5 text-left text-sm ${
                    deliveryMethod === 'courier'
                      ? 'border-[#FDE844] bg-[#181913] text-[#F5F4EA]'
                      : 'border-[#8B8A74] text-[#E1E0C3] hover:border-[#FDE844]'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold">
                    <span>Курьер по Перми</span>
                    <span className="text-[#FDE844]">+{formatPriceRub(COURIER_DELIVERY_RUB)}</span>
                  </div>
                </button>
              </div>
            </fieldset>

            {deliveryMethod === 'courier' && (
              <div className="mt-4">
                <label
                  htmlFor="delivery-address"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#E1E0C3]"
                >
                  Адрес доставки по Перми
                </label>
                <input
                  id="delivery-address"
                  type="text"
                  required
                  value={deliveryAddress}
                  onChange={(event) => setDeliveryAddress(event.target.value)}
                  className="mt-1.5 w-full border border-[#8B8A74] bg-[#181913] px-3.5 py-2.5 text-sm text-[#F5F4EA] focus:border-[#FDE844]"
                />
              </div>
            )}

            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="order-name"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#E1E0C3]"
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
                  className="mt-1.5 w-full border border-[#8B8A74] bg-[#181913] px-3.5 py-2.5 text-sm text-[#F5F4EA] focus:border-[#FDE844]"
                />
              </div>

              <div>
                <label
                  htmlFor="order-email"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#E1E0C3]"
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
                  className="mt-1.5 w-full border border-[#8B8A74] bg-[#181913] px-3.5 py-2.5 text-sm text-[#F5F4EA] focus:border-[#FDE844]"
                />
              </div>

              <div>
                <label
                  htmlFor="order-phone"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#E1E0C3]"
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
                  className="mt-1.5 w-full border border-[#8B8A74] bg-[#181913] px-3.5 py-2.5 text-sm text-[#F5F4EA] focus:border-[#FDE844]"
                />
              </div>
            </div>

            <div className="mt-6 space-y-2 border-t border-[#8B8A74]/50 pt-4 text-sm">
              <div className="flex justify-between text-[#E1E0C3]">
                <span>Товары</span>
                <span>{formatPriceRub(totals.subtotalRub)}</span>
              </div>
              <div className="flex justify-between text-[#E1E0C3]">
                <span>Доставка</span>
                <span>{formatPriceRub(totals.deliveryRub)}</span>
              </div>
              <div className="flex justify-between border-t border-[#8B8A74]/40 pt-2 font-display text-base font-extrabold text-[#FDE844]">
                <span>Итого к оплате</span>
                <span>{formatPriceRub(totals.totalRub)}</span>
              </div>
            </div>

            <label className="mt-5 flex items-start gap-3 border border-[#8B8A74]/60 bg-[#181913] p-3.5 text-xs leading-relaxed text-[#E1E0C3]">
              <input
                type="checkbox"
                checked={demoPaidConfirmed}
                onChange={(event) => setDemoPaidConfirmed(event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#FDE844]"
              />
              <span>
                Подтверждаю демонстрационную оплату заказа (учебный режим — банковское списание не
                выполняется).
              </span>
            </label>

            {submitError && (
              <p
                role="alert"
                className="mt-4 border border-red-400 bg-red-950/40 p-3 text-xs text-red-200"
              >
                {submitError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || hasUnavailableLines}
              className="chamfer-corner mt-6 w-full bg-[#FDE844] px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-[#181913] hover:bg-[#C8B72A] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? 'Оформляем заказ...' : 'Оформить и оплатить (демо)'}
            </button>
          </form>
        </div>
      )}
    </main>
  );
}
