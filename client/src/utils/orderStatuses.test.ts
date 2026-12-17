import { describe, expect, it } from 'vitest';
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_SEQUENCE,
  REQUEST_STATUS_LABELS,
  getAllowedNextOrderStatuses,
} from './orderStatuses';

describe('orderStatuses helpers', () => {
  it('provides Russian labels for all order and request statuses', () => {
    expect(ORDER_STATUS_LABELS.received).toBe('Принят');
    expect(ORDER_STATUS_LABELS.issued).toBe('Выдан');
    expect(ORDER_STATUS_LABELS.cancelled).toBe('Отменён');
    expect(ORDER_STATUS_SEQUENCE).toContain('cancelled');
    expect(REQUEST_STATUS_LABELS.quoted).toBe('Оценена');
  });

  it('allows stepping forward, one step back, or cancelling before issued', () => {
    expect(getAllowedNextOrderStatuses('received')).toEqual([
      'received',
      'printing',
      'cancelled',
    ]);
    expect(getAllowedNextOrderStatuses('printing')).toEqual([
      'received',
      'printing',
      'ready',
      'cancelled',
    ]);
    expect(getAllowedNextOrderStatuses('ready')).toEqual([
      'printing',
      'ready',
      'issued',
      'cancelled',
    ]);
  });

  it('locks issued and cancelled orders from further transitions', () => {
    expect(getAllowedNextOrderStatuses('issued')).toEqual(['issued']);
    expect(getAllowedNextOrderStatuses('cancelled')).toEqual(['cancelled']);
  });
});
