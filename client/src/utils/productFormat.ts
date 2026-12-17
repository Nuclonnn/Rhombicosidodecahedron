import type { Product } from '../types/shop';

export function pluralRu(count: number, one: string, few: string, many: string): string {
  const mod100 = Math.abs(count) % 100;
  const mod10 = mod100 % 10;
  if (mod100 >= 11 && mod100 <= 14) return `${count} ${many}`;
  if (mod10 === 1) return `${count} ${one}`;
  if (mod10 >= 2 && mod10 <= 4) return `${count} ${few}`;
  return `${count} ${many}`;
}

export function pluralModels(count: number): string {
  return pluralRu(count, 'модель', 'модели', 'моделей');
}

export function pluralVariants(count: number): string {
  return pluralRu(count, 'комплектация', 'комплектации', 'комплектаций');
}

export interface ProductSummary {
  minPriceRub: number;
  hasVaryingPrice: boolean;
  inStock: boolean;
  scalesLabel: string;
}

export function getProductSummary(product: Product): ProductSummary {
  const prices = product.variants.map((variant) => variant.priceRub);
  const minPriceRub =
    prices.length > 0 ? Math.min(...prices) : (product.minPriceRub ?? 0);
  const maxPriceRub = prices.length > 0 ? Math.max(...prices) : minPriceRub;
  const hasVaryingPrice = prices.length > 1 && minPriceRub !== maxPriceRub;
  const inStock =
    product.variants.length > 0
      ? product.variants.some((variant) => variant.stock > 0)
      : Boolean(product.inStock);

  const uniqueScales = Array.from(
    new Set(product.variants.map((variant) => variant.scaleMm)),
  ).sort((a, b) => a - b);

  const scalesLabel =
    uniqueScales.length === 0
      ? ''
      : uniqueScales.length === 1
        ? `${uniqueScales[0]} мм`
        : `${uniqueScales[0]}–${uniqueScales[uniqueScales.length - 1]} мм`;

  return {
    minPriceRub,
    hasVaryingPrice,
    inStock,
    scalesLabel,
  };
}
