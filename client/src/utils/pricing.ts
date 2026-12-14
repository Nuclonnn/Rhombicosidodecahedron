export const COURIER_DELIVERY_RUB = 350;

export interface PricedLine {
  unitPriceRub: number;
  quantity: number;
}

export function clampQuantity(quantity: number, maxStock: number): number {
  if (maxStock <= 0) {
    return 0;
  }
  return Math.min(Math.max(1, Math.trunc(quantity)), maxStock);
}

export function calculateOrderTotal(
  items: PricedLine[],
  deliveryCode: 'pickup' | 'courier',
): { subtotalRub: number; deliveryRub: number; totalRub: number } {
  const subtotalRub = items.reduce(
    (sum, item) => sum + Math.max(0, item.unitPriceRub) * Math.max(0, item.quantity),
    0,
  );
  const deliveryRub = items.length > 0 && deliveryCode === 'courier' ? COURIER_DELIVERY_RUB : 0;

  return {
    subtotalRub,
    deliveryRub,
    totalRub: subtotalRub + deliveryRub,
  };
}

export function formatPriceRub(amount: number): string {
  return `${Math.round(amount).toLocaleString('ru-RU')} ₽`;
}
