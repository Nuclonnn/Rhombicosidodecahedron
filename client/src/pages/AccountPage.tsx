import { Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UnifiedAuthForm } from '../components/UnifiedAuthForm';
import { useAuth } from '../context/useAuth';
import { ApiError, apiFetch } from '../lib/api';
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

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <p className="text-sm text-[#E1E0C3]">Проверяем сессию...</p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <UnifiedAuthForm />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-12">
      <section className="flex flex-wrap items-center justify-between gap-4 border border-[#8B8A74] bg-[#22241C] p-6 sm:p-8">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#F5F4EA]">{user.name}</h1>
          <p className="mt-1 text-sm text-[#E1E0C3]">{user.email}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {(user.role === 'manager' || user.role === 'admin') && (
            <Link
              to="/staff"
              className="bg-[#FDE844] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#181913] hover:bg-[#C8B72A]"
            >
              Панель сотрудника
            </Link>
          )}
          <button
            type="button"
            onClick={() => void logout()}
            className="border border-[#8B8A74] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#F5F4EA] hover:border-[#FDE844] hover:text-[#FDE844]"
          >
            Выйти
          </button>
        </div>
      </section>

      {lastMigration && (
        <div
          role="status"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 border-l-4 border-[#FDE844] bg-[#22241C] px-5 py-3.5 text-sm text-[#F5F4EA]"
        >
          <span>
            Перенесено в аккаунт: заказов — {lastMigration.orders}, заявок —{' '}
            {lastMigration.customRequests}, избранного — {lastMigration.favourites}.
          </span>
          <button
            type="button"
            onClick={clearMigrationNotice}
            className="text-xs font-bold uppercase text-[#FDE844] underline"
          >
            Скрыть
          </button>
        </div>
      )}

      <div
        role="tablist"
        aria-label="Разделы кабинета"
        className="mt-8 flex flex-wrap gap-2 border-b border-[#8B8A74]/50 pb-4"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'orders'}
          onClick={() => setTab('orders')}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider ${
            tab === 'orders'
              ? 'bg-[#FDE844] text-[#181913]'
              : 'border border-[#8B8A74] text-[#E1E0C3]'
          }`}
        >
          Заказы ({orders.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'requests'}
          onClick={() => setTab('requests')}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider ${
            tab === 'requests'
              ? 'bg-[#FDE844] text-[#181913]'
              : 'border border-[#8B8A74] text-[#E1E0C3]'
          }`}
        >
          Кастомные заявки ({requests.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'favourites'}
          onClick={() => setTab('favourites')}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider ${
            tab === 'favourites'
              ? 'bg-[#FDE844] text-[#181913]'
              : 'border border-[#8B8A74] text-[#E1E0C3]'
          }`}
        >
          Избранное ({favouriteProducts.length})
        </button>
      </div>

      {dataError && (
        <p role="alert" className="mt-6 border border-red-400 bg-red-950/40 p-4 text-sm text-red-200">
          {dataError}
        </p>
      )}
      {dataLoading && <p className="mt-6 text-sm text-[#E1E0C3]">Загружаем данные кабинета...</p>}

      {!dataLoading && !dataError && tab === 'orders' && (
        <section className="mt-6 space-y-4">
          {orders.length === 0 && (
            <p className="border border-[#8B8A74]/60 bg-[#22241C] p-6 text-sm text-[#E1E0C3]">
              У вас пока нет оформленных заказов.
            </p>
          )}
          {orders.map((order) => (
            <article key={order.id} className="border border-[#8B8A74] bg-[#22241C] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#8B8A74]/40 pb-3">
                <span className="font-display text-sm font-bold text-[#F5F4EA]">
                  Заказ №{order.id}
                  {order.createdAt ? ` · ${formatDateRu(order.createdAt)}` : ''}
                </span>
                <span className="bg-[#FDE844] px-2.5 py-1 text-xs font-bold uppercase text-[#181913]">
                  {ORDER_STATUS_LABELS[order.status]}
                </span>
              </div>
              <ul className="mt-4 space-y-2 text-sm text-[#E1E0C3]">
                {order.items.map((item) => (
                  <li key={item.variantId} className="flex justify-between gap-4">
                    <Link
                      to={`/product/${item.productSlug}`}
                      className="hover:text-[#FDE844] hover:underline"
                    >
                      {item.productTitle} ({item.variantLabel}) × {item.quantity}
                    </Link>
                    <span className="font-semibold text-[#F5F4EA]">
                      {formatPriceRub(item.unitPriceRub * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#8B8A74]/40 pt-3 text-sm">
                <span className="text-xs text-[#E1E0C3]">
                  {order.deliveryMethodCode === 'courier'
                    ? `Курьер: ${order.deliveryAddress ?? ''} (+${formatPriceRub(order.deliveryRub)})`
                    : 'Самовывоз (ул. Героев Хасана)'}
                </span>
                <span className="font-display font-bold text-[#FDE844]">
                  Итого: {formatPriceRub(order.totalRub)}
                </span>
              </div>
            </article>
          ))}
        </section>
      )}

      {!dataLoading && !dataError && tab === 'requests' && (
        <section className="mt-6 space-y-4">
          {requests.length === 0 && (
            <p className="border border-[#8B8A74]/60 bg-[#22241C] p-6 text-sm text-[#E1E0C3]">
              Кастомных заявок пока нет.
            </p>
          )}
          {requests.map((reqItem) => (
            <article key={reqItem.id} className="border border-[#8B8A74] bg-[#22241C] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-display text-sm font-bold text-[#F5F4EA]">
                  Заявка №{reqItem.id} ·{' '}
                  {reqItem.workType === 'print' ? 'Печать по файлу' : 'Моделирование и печать'}
                </span>
                <span className="border border-[#FDE844] px-2.5 py-1 text-xs font-bold uppercase text-[#FDE844]">
                  {REQUEST_STATUS_LABELS[reqItem.status]}
                </span>
              </div>
              <p className="mt-3 text-sm text-[#E1E0C3]">{reqItem.description}</p>
              {(reqItem.fileUrl || reqItem.externalLink) && (
                <div className="mt-3 flex flex-wrap gap-3 text-xs">
                  {reqItem.fileUrl && (
                    <a
                      href={reqItem.fileUrl}
                      download
                      className="border border-[#8B8A74] px-2.5 py-1 font-semibold text-[#F5F4EA] hover:border-[#FDE844] hover:text-[#FDE844]"
                    >
                      Скачать прикреплённый файл
                    </a>
                  )}
                  {reqItem.externalLink && (
                    <a
                      href={reqItem.externalLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="border border-[#8B8A74] px-2.5 py-1 font-semibold text-[#F5F4EA] hover:border-[#FDE844] hover:text-[#FDE844]"
                    >
                      Открыть внешнюю ссылку
                    </a>
                  )}
                </div>
              )}
              {(reqItem.quotedPriceRub != null || reqItem.staffNote) && (
                <div className="mt-4 border-l-4 border-[#FDE844] bg-[#181913] p-4 text-sm">
                  {reqItem.quotedPriceRub != null && (
                    <p className="font-display font-bold text-[#FDE844]">
                      Оценка студии: {formatPriceRub(reqItem.quotedPriceRub)}
                    </p>
                  )}
                  {reqItem.staffNote && <p className="mt-1 text-[#E1E0C3]">{reqItem.staffNote}</p>}
                </div>
              )}
            </article>
          ))}
        </section>
      )}

      {!dataLoading && !dataError && tab === 'favourites' && (
        <section className="mt-6">
          {favouriteProducts.length === 0 ? (
            <p className="border border-[#8B8A74]/60 bg-[#22241C] p-6 text-sm text-[#E1E0C3]">
              В избранном пока нет моделей.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {favouriteProducts.map((product) => (
                <article
                  key={product.id}
                  className="flex flex-col justify-between border border-[#8B8A74] bg-[#22241C] p-5"
                >
                  <div>
                    <Link
                      to={`/product/${product.slug}`}
                      className="font-display text-base font-bold text-[#F5F4EA] hover:text-[#FDE844]"
                    >
                      {product.title}
                    </Link>
                    <p className="mt-2 text-xs text-[#E1E0C3]">
                      {product.category.name} · {product.material.name}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-[#8B8A74]/40 pt-3">
                    <span className="font-display text-sm font-bold text-[#FDE844]">
                      от {formatPriceRub(product.minPriceRub ?? 0)}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleRemoveFavourite(product.id)}
                      className="inline-flex items-center gap-1.5 text-xs text-[#E1E0C3] hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Убрать
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
