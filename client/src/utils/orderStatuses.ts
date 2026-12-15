import type { CustomRequestStatus, OrderStatus } from '../types/shop';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  received: 'Принят',
  printing: 'Печатается',
  ready: 'Готов к выдаче',
  issued: 'Выдан',
};

export const ORDER_STATUS_SEQUENCE: OrderStatus[] = ['received', 'printing', 'ready', 'issued'];

export const REQUEST_STATUS_LABELS: Record<CustomRequestStatus, string> = {
  new: 'Новая',
  quoted: 'Оценена',
  in_progress: 'В работе',
  done: 'Готова',
};

export function getAllowedNextOrderStatuses(current: OrderStatus): OrderStatus[] {
  const index = ORDER_STATUS_SEQUENCE.indexOf(current);
  if (index === -1 || current === 'issued') {
    return ['issued'];
  }

  const allowed: OrderStatus[] = [current];
  if (index > 0) {
    allowed.unshift(ORDER_STATUS_SEQUENCE[index - 1]);
  }
  if (index < ORDER_STATUS_SEQUENCE.length - 1) {
    allowed.push(ORDER_STATUS_SEQUENCE[index + 1]);
  }
  return allowed;
}
