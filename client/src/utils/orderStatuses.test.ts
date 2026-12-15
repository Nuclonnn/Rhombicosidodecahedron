import { describe, expect, it } from 'vitest';
import {
  ORDER_STATUS_LABELS,
  REQUEST_STATUS_LABELS,
  getAllowedNextOrderStatuses,
} from './orderStatuses';

describe('orderStatuses helpers', () => {
  it('provides Russian labels for all order and request statuses', () => {
    expect(ORDER_STATUS_LABELS.received).toBe('Принят');
    expect(ORDER_STATUS_LABELS.issued).toBe('Выдан');
    expect(REQUEST_STATUS_LABELS.quoted).toBe('Оценена');
  });

  it('allows stepping forward and one step back before issued', () => {
    expect(getAllowedNextOrderStatuses('received')).toEqual(['received', 'printing']);
    expect(getAllowedNextOrderStatuses('printing')).toEqual(['received', 'printing', 'ready']);
    expect(getAllowedNextOrderStatuses('ready')).toEqual(['printing', 'ready', 'issued']);
  });

  it('locks issued orders from moving backwards', () => {
    expect(getAllowedNextOrderStatuses('issued')).toEqual(['issued']);
  });
});
