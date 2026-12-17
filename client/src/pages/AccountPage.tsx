import { SlidersHorizontal, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FacetDivider } from '../components/FacetDivider';
import { PageBanner } from '../components/PageBanner';
import { ProductMedia } from '../components/ProductMedia';
import { UnifiedAuthForm } from '../components/UnifiedAuthForm';
import { useAuth } from '../context/useAuth';
import { ApiError, apiFetch } from '../lib/api';
import { isStaffRole } from '../routes';
import type { CustomRequestView, OrderView, Product } from '../types/shop';
import { ORDER_STATUS_LABELS, REQUEST_STATUS_LABELS } from '../utils/orderStatuses';
import { formatPriceRub } from '../utils/pricing';

type AccountTab = 'orders' | 'requests' | 'favourites';

function formatDateRu(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('ru-RU');
}

export function AccountPage() {
  const { user, loading, lastMigration, clearMigrationNotice, logout } = useAuth();
  const [tab, setTab] = useState<AccountTab>('orders');
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [requests, setRequests] = useState<CustomRequestView[]>([]);
  const [favouriteProducts, setFavouriteProducts] = useState<Product[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [cancellingOrderId, setCancellingOrderId] = useState<number | null>(null);

  useEffect(() => {
    if (!user) {
      setOrders([]);
      setRequests([]);
      setFavouriteProducts([]);
      setDataError(null);
      return;
    }

    let cancelled = false;
    setDataLoading(true);
    setDataError(null);

    Promise.all([
      apiFetch<{ orders: OrderView[] }>('/api/orders/my'),
      apiFetch<{ requests: CustomRequestView[] }>('/api/custom-requests/my').catch((err) => {
        if (err instanceof ApiError && err.status === 404) {
          return { requests: [] };
        }
        throw err;
      }),
      apiFetch<{ productIds: number[] }>('/api/favourites'),
      apiFetch<{ products: Product[] }>('/api/products'),
    ])
      .then(([ordersData, requestsData, favData, productsData]) => {
        if (cancelled) return;
        setOrders(ordersData.orders);
        setRequests(requestsData.requests);
        const byId = new Map(productsData.products.map((product) => [product.id, product]));
        const orderedFavs = favData.productIds
          .map((id) => byId.get(id))
          .filter((item): item is Product => Boolean(item));
        setFavouriteProducts(orderedFavs);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setDataError(err instanceof Error ? err.message : 'Не удалось загрузить данные кабинета');
        }
      })
      .finally(() => {
        if (!cancelled) setDataLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  async function handleRemoveFavourite(productId: number) {
    setDataError(null);
    try {
      await apiFetch(`/api/favourites/${productId}`, { method: 'DELETE' });
      setFavouriteProducts((prev) => prev.filter((item) => item.id !== productId));
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Не удалось убрать модель из избранного');
    }
  }

  async function handleCancelOrder(orderId: number) {
    setDataError(null);
    setCancellingOrderId(orderId);
    try {
      await apiFetch<{ order: { id: number; status: 'cancelled' } }>(`/api/orders/${orderId}/cancel`, {
        method: 'POST',
      });
      setOrders((prev) =>
        prev.map((order) => (order.id === orderId ? { ...order, status: 'cancelled' } : order)),
      );
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Не удалось отменить заказ');
    } finally {
      setCancellingOrderId(null);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-[1200px] px-4 py-14 sm:px-6">
        <p className="text-sm text-[#E1E0C3]">Проверяем сессию...</p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="overflow-x-clip bg-[#181913] text-[#E1E0C3]">
        <PageBanner
          angle="wedge"
          title="Личный кабинет"
          description="Единый вход и регистрация по почте — все гостевые заказы и избранное перенесутся автоматически."
        />
        <FacetDivider variant="dark-fold" />
        <section className="bg-[#22241C] py-12 sm:py-16">
          <div className="mx-auto grid w-full max-w-[1040px] items-start gap-8 px-4 sm:px-6 lg:grid-cols-12">
            <div className="surface-light clip-chamfer-lg bg-[#E1E0C3] text-[#181913] lg:col-span-5">
              <div className="p-6 sm:p-7">
                <h2 className="font-display text-lg font-bold">Что доступно в кабинете</h2>
                <ul className="mt-4 space-y-3 border-t border-[#181913]/25 pt-4 text-sm leading-relaxed text-[#22241C]">
                  <li>• История заказов и актуальный статус печати и готовности.</li>
                  <li>• Кастомные заявки с оценкой цены и комментарием от менеджера.</li>
                  <li>• Избранные модели, синхронизированные между устройствами.</li>
                  <li>• Возможность оставлять отзывы на странице каждой фигурки.</li>
                </ul>
              </div>
              <div className="flex h-2.5 w-full" aria-hidden="true">
                <span className="h-full w-2/3 bg-[#C8B72A]" />
                <span className="h-full flex-1 bg-[#FDE844]" />
              </div>
            </div>

            <div className="lg:col-span-7">
              <UnifiedAuthForm />
            </div>
          </div>
        </section>
        <FacetDivider variant="slate-to-dark" />
      </main>
    );
  }

  const showStaffLink = isStaffRole(user.role);

  return (
    <main className="overflow-x-clip bg-[#181913] text-[#E1E0C3]">
      <PageBanner
        angle="wedge"
        title={user.name}
        description={user.email}
        aside={
          <div className="flex flex-wrap gap-3 lg:justify-end">
            {showStaffLink && (
              <Link
                to="/staff"
                className="clip-chamfer-tr-sm inline-flex min-h-[44px] items-center gap-2 bg-[#181913] px-4 py-2.5 text-sm font-bold text-[#FDE844] no-underline transition-colors hover:bg-[#22241C]"
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                Панель сотрудника
              </Link>
            )}
            <button
              type="button"
              onClick={() => void logout()}
              className="min-h-[44px] border border-[#181913] bg-[#F5F4EA] px-5 py-2.5 text-sm font-bold text-[#181913] transition-colors hover:bg-[#E1E0C3] lg:border-[#181913]"
            >
              Выйти
            </button>
          </div>
        }
      />

      <FacetDivider variant="dark-to-slate-left" />

      <section className="bg-[#22241C] py-10 sm:py-14">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          {lastMigration && (
            <div
              role="status"
              className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-[#FDE844] border-l-4 bg-[#181913] px-5 py-3.5 text-sm text-[#F5F4EA]"
            >
              <span>
                Перенесено в аккаунт: заказов — {lastMigration.orders}, заявок —{' '}
                {lastMigration.customRequests}, избранного — {lastMigration.favourites}.
              </span>
              <button
                type="button"
                onClick={clearMigrationNotice}
                className="text-xs font-bold text-[#FDE844] underline"
              >
                Скрыть
              </button>
            </div>
          )}

          <div
            role="tablist"
            aria-label="Разделы кабинета"
            className="flex flex-wrap gap-2 border-b-2 border-[#8B8A74]/50 pb-4"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'orders'}
              onClick={() => setTab('orders')}
              className={`min-h-[42px] px-4 py-2 text-sm font-bold tabular-nums transition-colors ${
                tab === 'orders'
                  ? 'clip-chamfer-tr-sm bg-[#FDE844] text-[#181913]'
                  : 'border border-[#8B8A74] bg-[#181913] text-[#E1E0C3] hover:border-[#FDE844]'
              }`}
            >
              Заказы ({orders.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'requests'}
              onClick={() => setTab('requests')}
              className={`min-h-[42px] px-4 py-2 text-sm font-bold tabular-nums transition-colors ${
                tab === 'requests'
                  ? 'clip-chamfer-tr-sm bg-[#FDE844] text-[#181913]'
                  : 'border border-[#8B8A74] bg-[#181913] text-[#E1E0C3] hover:border-[#FDE844]'
              }`}
            >
              Кастомные заявки ({requests.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'favourites'}
              onClick={() => setTab('favourites')}
              className={`min-h-[42px] px-4 py-2 text-sm font-bold tabular-nums transition-colors ${
                tab === 'favourites'
                  ? 'clip-chamfer-tr-sm bg-[#FDE844] text-[#181913]'
                  : 'border border-[#8B8A74] bg-[#181913] text-[#E1E0C3] hover:border-[#FDE844]'
              }`}
            >
              Избранное ({favouriteProducts.length})
            </button>
          </div>

          {dataError && (
            <p
              role="alert"
              className="mt-6 border border-[#FF7A59] bg-[#311E19] p-4 text-sm text-[#F5F4EA]"
            >
              {dataError}
            </p>
          )}
          {dataLoading && <p className="mt-6 text-sm text-[#E1E0C3]">Загружаем данные кабинета...</p>}

          {!dataLoading && !dataError && tab === 'orders' && (
            <section className="mt-6 space-y-4">
              {orders.length === 0 && (
                <div className="border border-[#8B8A74]/60 bg-[#181913] p-8">
                  <p className="text-sm text-[#E1E0C3]">У вас пока нет оформленных заказов.</p>
                  <Link
                    to="/catalog"
                    className="clip-chamfer-tr-sm mt-4 inline-block bg-[#FDE844] px-5 py-2.5 text-xs font-bold text-[#181913] no-underline hover:bg-[#C8B72A]"
                  >
                    Открыть каталог
                  </Link>
                </div>
              )}
              {orders.map((order) => (
                <article
                  key={order.id}
                  className={`border border-[#8B8A74]/70 border-l-4 bg-[#181913] p-6 ${
                    order.status === 'cancelled'
                      ? 'border-l-[#8B8A74] opacity-80'
                      : 'border-l-[#FDE844]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#8B8A74]/40 pb-3">
                    <span className="font-display text-sm font-bold text-[#F5F4EA]">
                      Заказ №{order.id}
                      {order.createdAt ? ` · ${formatDateRu(order.createdAt)}` : ''}
                    </span>
                    <span
                      className={`px-2.5 py-1 text-xs font-bold ${
                        order.status === 'cancelled'
                          ? 'border border-[#8B8A74] text-[#B7B69E]'
                          : 'bg-[#FDE844] text-[#181913]'
                      }`}
                    >
                      {ORDER_STATUS_LABELS[order.status]}
                    </span>
                  </div>
                  <ul className="mt-4 space-y-2 text-sm text-[#E1E0C3]">
                    {order.items.map((item) => (
                      <li key={item.variantId} className="flex justify-between gap-4">
                        <Link
                          to={`/product/${item.productSlug}`}
                          className="text-[#E1E0C3] no-underline hover:text-[#FDE844] hover:underline"
                        >
                          {item.productTitle} ({item.variantLabel}) × {item.quantity}
                        </Link>
                        <span className="font-semibold text-[#F5F4EA] tabular-nums">
                          {formatPriceRub(item.unitPriceRub * item.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#8B8A74]/40 pt-3 text-sm">
                    <span className="text-xs text-[#B7B69E]">
                      {order.deliveryMethodCode === 'courier'
                        ? `Курьер: ${order.deliveryAddress ?? ''} (+${formatPriceRub(order.deliveryRub)})`
                        : 'Самовывоз (ул. Героев Хасана)'}
                    </span>
                    <div className="flex flex-wrap items-center gap-4">
                      {order.status === 'received' && (
                        <button
                          type="button"
                          disabled={cancellingOrderId === order.id}
                          onClick={() => void handleCancelOrder(order.id)}
                          className="border border-[#8B8A74] px-3 py-1.5 text-xs font-bold text-[#E1E0C3] transition-colors hover:border-[#FF7A59] hover:text-[#FF7A59] disabled:opacity-50"
                        >
                          {cancellingOrderId === order.id ? 'Отменяем...' : 'Отменить заказ'}
                        </button>
                      )}
                      <span className="font-display font-bold text-[#FDE844] tabular-nums">
                        Итого: {formatPriceRub(order.totalRub)}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </section>
          )}

          {!dataLoading && !dataError && tab === 'requests' && (
            <section className="mt-6 space-y-4">
              {requests.length === 0 && (
                <div className="border border-[#8B8A74]/60 bg-[#181913] p-8">
                  <p className="text-sm text-[#E1E0C3]">Кастомных заявок пока нет.</p>
                  <Link
                    to="/custom"
                    className="clip-chamfer-tr-sm mt-4 inline-block bg-[#FDE844] px-5 py-2.5 text-xs font-bold text-[#181913] no-underline hover:bg-[#C8B72A]"
                  >
                    Отправить заявку
                  </Link>
                </div>
              )}
              {requests.map((reqItem) => (
                <article
                  key={reqItem.id}
                  className="border border-[#8B8A74]/70 border-l-4 border-l-[#C8B72A] bg-[#181913] p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="font-display text-sm font-bold text-[#F5F4EA]">
                      Заявка №{reqItem.id} ·{' '}
                      {reqItem.workType === 'print' ? 'Печать по файлу' : 'Моделирование и печать'}
                    </span>
                    <span className="border border-[#FDE844] px-2.5 py-1 text-xs font-bold text-[#FDE844]">
                      {REQUEST_STATUS_LABELS[reqItem.status]}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[#E1E0C3]">
                    {reqItem.description}
                  </p>
                  {(reqItem.fileUrl || reqItem.externalLink) && (
                    <div className="mt-3 flex flex-wrap gap-3 text-xs">
                      {reqItem.fileUrl && (
                        <a
                          href={reqItem.fileUrl}
                          download
                          className="border border-[#8B8A74] px-3 py-1.5 font-semibold text-[#F5F4EA] no-underline hover:border-[#FDE844] hover:text-[#FDE844]"
                        >
                          Скачать прикреплённый файл
                        </a>
                      )}
                      {reqItem.externalLink && (
                        <a
                          href={reqItem.externalLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="border border-[#8B8A74] px-3 py-1.5 font-semibold text-[#F5F4EA] no-underline hover:border-[#FDE844] hover:text-[#FDE844]"
                        >
                          Открыть внешнюю ссылку
                        </a>
                      )}
                    </div>
                  )}
                  {(reqItem.quotedPriceRub != null || reqItem.staffNote) && (
                    <div className="surface-light mt-4 border-l-4 border-[#181913] bg-[#E1E0C3] p-4 text-sm text-[#181913]">
                      {reqItem.quotedPriceRub != null && (
                        <p className="font-display font-bold tabular-nums">
                          Оценка студии: {formatPriceRub(reqItem.quotedPriceRub)}
                        </p>
                      )}
                      {reqItem.staffNote && (
                        <p className="mt-1 text-[#22241C]">{reqItem.staffNote}</p>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </section>
          )}

          {!dataLoading && !dataError && tab === 'favourites' && (
            <section className="mt-6">
              {favouriteProducts.length === 0 ? (
                <div className="border border-[#8B8A74]/60 bg-[#181913] p-8">
                  <p className="text-sm text-[#E1E0C3]">В избранном пока нет моделей.</p>
                </div>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {favouriteProducts.map((product) => (
                    <article
                      key={product.id}
                      className="flex flex-col border border-[#8B8A74]/70 bg-[#181913]"
                    >
                      <Link to={`/product/${product.slug}`} className="block p-2.5 pb-0">
                        <ProductMedia product={product} compact chamfered />
                      </Link>
                      <div className="flex flex-1 flex-col justify-between p-4">
                        <div>
                          <Link
                            to={`/product/${product.slug}`}
                            className="font-display text-base font-semibold text-[#F5F4EA] no-underline hover:text-[#FDE844]"
                          >
                            {product.title}
                          </Link>
                          <p className="mt-1.5 text-xs text-[#B7B69E]">
                            {product.category.name} · {product.material.name}
                          </p>
                        </div>
                        <div className="mt-4 flex items-center justify-between border-t border-[#8B8A74]/40 pt-3">
                          <span className="font-display text-sm font-bold text-[#FDE844] tabular-nums">
                            от {formatPriceRub(product.minPriceRub ?? 0)}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleRemoveFavourite(product.id)}
                            className="inline-flex items-center gap-1.5 text-xs text-[#E1E0C3] hover:text-[#FF7A59]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Убрать
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      </section>
      <FacetDivider variant="slate-to-dark" />
    </main>
  );
}
