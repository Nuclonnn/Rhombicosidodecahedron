import { useEffect, useState } from 'react';
import { StyledSelect, type SelectOption } from './StyledSelect';
import { ApiError, apiFetch } from '../lib/api';
import type { OrderStatus, OrderView } from '../types/shop';
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_SEQUENCE,
  getAllowedNextOrderStatuses,
} from '../utils/orderStatuses';
import { formatPriceRub } from '../utils/pricing';

type StatusFilter = 'all' | OrderStatus;

const FILTER_OPTIONS: SelectOption<StatusFilter>[] = [
  { value: 'all', label: 'Все статусы' },
  ...ORDER_STATUS_SEQUENCE.map((status) => ({
    value: status,
    label: ORDER_STATUS_LABELS[status],
  })),
];

export function StaffOrdersTab() {
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [apiPending, setApiPending] = useState(false);
  const [savingId, setSavingId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setApiPending(false);

    const query = filter === 'all' ? '' : `?status=${filter}`;
    apiFetch<{ orders: OrderView[] }>(`/api/staff/orders${query}`)
      .then((data) => {
        if (!cancelled) setOrders(data.orders);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 404) {
          setApiPending(true);
          setOrders([]);
          return;
        }
        setError(err instanceof Error ? err.message : 'Не удалось загрузить заказы');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [filter]);

  async function handleStatusChange(orderId: number, nextStatus: OrderStatus) {
    setSavingId(orderId);
    setError(null);
    try {
      await apiFetch(`/api/staff/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setOrders((prev) =>
        prev
          .map((order) => (order.id === orderId ? { ...order, status: nextStatus } : order))
          .filter((order) => filter === 'all' || order.status === filter),
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Не удалось обновить статус заказа');
    } finally {
      setSavingId(null);
    }
  }

  return (
    <section className="mt-6 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 border border-[#8B8A74] bg-[#F5F4EA] p-4">
        <StyledSelect
          label="Фильтр по статусу"
          value={filter}
          options={FILTER_OPTIONS}
          onChange={setFilter}
          tone="light"
        />
        <p className="text-xs font-semibold uppercase tracking-wider text-[#22241C]">
          Найдено заказов: {orders.length}
        </p>
      </div>

      {loading && <p className="text-sm text-[#22241C]">Загружаем заказы...</p>}
      {apiPending && (
        <p className="border-l-4 border-[#181913] bg-[#F5F4EA] p-4 text-sm text-[#22241C]">
          Серверный маршрут <code>/api/staff/orders</code> ещё не подключён на бэкенде.
        </p>
      )}
      {error && (
        <p role="alert" className="border-l-4 border-red-700 bg-red-100 p-4 text-sm text-red-900">
          {error}
        </p>
      )}

      {!loading && !error && !apiPending && orders.length === 0 && (
        <p className="border border-[#8B8A74] bg-[#F5F4EA] p-6 text-sm text-[#22241C]">
          Заказов с выбранным статусом нет.
        </p>
      )}

      <div className="space-y-4">
        {orders.map((order) => {
          const allowedOptions: SelectOption<OrderStatus>[] = getAllowedNextOrderStatuses(
            order.status,
          ).map((status) => ({
            value: status,
            label: ORDER_STATUS_LABELS[status],
          }));
          const contactParts = [order.customerName ?? 'Покупатель', order.contactEmail, order.phone]
            .filter(Boolean)
            .join(' · ');

          return (
            <article
              key={order.id}
              className={`border bg-[#F5F4EA] p-5 text-[#181913] ${
                order.status === 'cancelled'
                  ? 'border-[#8B8A74] opacity-75'
                  : 'border-[#181913]'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#8B8A74] pb-4">
                <div>
                  <h2 className="font-display text-base font-extrabold">Заказ №{order.id}</h2>
                  <p className="mt-1 text-xs text-[#22241C]">{contactParts}</p>
                  <p className="mt-1 text-xs text-[#22241C]">
                    {order.deliveryMethodCode === 'courier'
                      ? `Курьер: ${order.deliveryAddress ?? ''}`
                      : 'Самовывоз (ул. Героев Хасана)'}
                  </p>
                </div>

                <StyledSelect
                  label="Статус заказа"
                  value={order.status}
                  options={allowedOptions}
                  disabled={savingId === order.id || allowedOptions.length <= 1}
                  onChange={(next) => {
                    if (next !== order.status) {
                      void handleStatusChange(order.id, next);
                    }
                  }}
                  tone="light"
                />
              </div>

              <ul className="mt-4 space-y-1.5 text-sm text-[#22241C]">
                {order.items.map((item) => (
                  <li key={item.variantId} className="flex justify-between gap-4">
                    <span>
                      {item.productTitle} ({item.variantLabel}) × {item.quantity}
                    </span>
                    <span className="font-semibold text-[#181913]">
                      {formatPriceRub(item.unitPriceRub * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex justify-end border-t border-[#8B8A74]/60 pt-3">
                <span className="font-display text-sm font-extrabold">
                  Итого: {formatPriceRub(order.totalRub)}
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
