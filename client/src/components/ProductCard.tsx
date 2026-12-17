import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Product } from '../types/shop';
import { formatPriceRub } from '../utils/pricing';
import { getProductSummary } from '../utils/productFormat';
import { ProductMedia } from './ProductMedia';

interface ProductCardProps {
  product: Product;
  eager?: boolean;
}

export function ProductCard({ product, eager = false }: ProductCardProps) {
  const { minPriceRub, hasVaryingPrice, inStock, scalesLabel } = getProductSummary(product);

  return (
    <article className="group flex h-full flex-col border border-[#8B8A74]/60 bg-[#22241C] transition-colors duration-300 hover:border-[#FDE844]">
      <Link
        to={`/product/${product.slug}`}
        className="flex h-full flex-col text-inherit no-underline"
      >
        <div className="relative bg-[#181913] p-2.5 pb-0">
          <div className="relative">
            <ProductMedia product={product} eager={eager} hoverZoom chamfered />
            <span
              className={`absolute top-2.5 left-2.5 px-2.5 py-1 text-xs font-bold ${
                inStock
                  ? 'bg-[#FDE844] text-[#181913]'
                  : 'border border-[#181913] bg-[#E1E0C3] text-[#181913]'
              }`}
            >
              {inStock ? 'В наличии' : 'Нет в наличии'}
            </span>
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
          <div>
            <p className="truncate text-xs text-[#B7B69E]">{product.category.name}</p>
            <h3 className="font-display mt-1.5 text-base leading-snug font-semibold text-[#F5F4EA] transition-colors duration-200 group-hover:text-[#FDE844]">
              {product.title}
            </h3>
            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#E1E0C3]/90">
              {product.description}
            </p>
            <p className="mt-3 text-xs text-[#B7B69E]">
              {product.material.name}
              {scalesLabel ? ` · ${scalesLabel}` : ''}
            </p>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-[#8B8A74]/40 pt-3.5">
            <strong className="font-display text-base font-bold text-[#FDE844] tabular-nums sm:text-lg">
              {hasVaryingPrice ? 'от ' : ''}
              {formatPriceRub(minPriceRub)}
            </strong>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#E1E0C3] transition-colors group-hover:text-[#FDE844]">
              Подробнее
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
