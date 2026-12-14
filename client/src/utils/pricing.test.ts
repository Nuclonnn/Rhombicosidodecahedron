import { describe, expect, it } from 'vitest';
import {
  COURIER_DELIVERY_RUB,
  calculateOrderTotal,
  clampQuantity,
  formatPriceRub,
} from './pricing';

describe('pricing utilities', () => {
  it('calculates pickup total with zero delivery', () => {
    expect(calculateOrderTotal([{ unitPriceRub: 990, quantity: 2 }], 'pickup')).toEqual({
      subtotalRub: 1980,
      deliveryRub: 0,
      totalRub: 1980,
    });
  });

  it('adds courier fee only when cart is non-empty', () => {
    expect(calculateOrderTotal([{ unitPriceRub: 1490, quantity: 1 }], 'courier')).toEqual({
      subtotalRub: 1490,
      deliveryRub: COURIER_DELIVERY_RUB,
      totalRub: 1840,
    });
    expect(calculateOrderTotal([], 'courier')).toEqual({
      subtotalRub: 0,
      deliveryRub: 0,
      totalRub: 0,
    });
  });

  it('clamps quantity to stock bounds', () => {
    expect(clampQuantity(0, 4)).toBe(1);
    expect(clampQuantity(10, 4)).toBe(4);
    expect(clampQuantity(2, 0)).toBe(0);
  });

  it('formats rubles with Russian grouping', () => {
    expect(formatPriceRub(2750)).toMatch(/^2[\s\u00a0]750 ₽$/);
  });
});
