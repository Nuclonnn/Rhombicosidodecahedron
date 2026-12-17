import type { CustomRequestStatus, OrderStatus } from '../types/shop';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  received: 'Принят',
  printing: 'Печатается',
  ready: 'Готов к выдаче',
  issued: 'Выдан',
  cancelled: 'Отменён',
};

const ACTIVE_ORDER_STEPS: OrderStatus[] = ['received', 'printing', 'ready', 'issued'];

export const ORDER_STATUS_SEQUENCE: OrderStatus[] = [
  'received',
  'printing',
  'ready',
  'issued',
  'cancelled',
];

export const REQUEST_STATUS_LABELS: Record<CustomRequestStatus, string> = {
  new: 'Новая',
  quoted: 'Оценена',
  in_progress: 'В работе',
  done: 'Готова',
};

export function getAllowedNextOrderStatuses(current: OrderStatus): OrderStatus[] {
  if (current === 'issued' || current === 'cancelled') {
    return [current];
  }

  const index = ACTIVE_ORDER_STEPS.indexOf(current);
  if (index === -1) {
    return [current];
  }

  const allowed: OrderStatus[] = [current];
  if (index > 0) {
    allowed.unshift(ACTIVE_ORDER_STEPS[index - 1]);
  }
  if (index < ACTIVE_ORDER_STEPS.length - 1) {
    allowed.push(ACTIVE_ORDER_STEPS[index + 1]);
  }
  allowed.push('cancelled');
  return allowed;
}
