import type { Product } from '../types/shop';

interface ProductMediaProps {
  product: Pick<Product, 'title' | 'imageUrl' | 'category'>;
  eager?: boolean;
  hoverZoom?: boolean;
  chamfered?: boolean;
  compact?: boolean;
  className?: string;
}

function CategoryGlyph({ slug }: { slug: string }) {
  return (
    <svg
      width="44"
      height="44"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.45"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      className="text-[#181913]"
    >
      {slug === 'terrain' && (
        <>
          <path d="M4 20h16" />
          <path d="M6 20v-8a6 6 0 0 1 12 0v8" />
          <path d="M9.5 20v-6a2.5 2.5 0 0 1 5 0v6" />
        </>
      )}
      {slug === 'cosplay' && (
        <>
          <polygon points="4,6 9,10 12,8.5 15,10 20,6 21,13 12,21 3,13" />
          <line x1="8" y1="13" x2="10.5" y2="13" />
          <line x1="13.5" y1="13" x2="16" y2="13" />
        </>
      )}
      {slug === 'scifi' && (
        <>
          <polygon points="12,3 20,8 18,18 12,21 6,18 4,8" />
          <polygon points="8.5,10 15.5,10 14.5,13.5 9.5,13.5" />
          <line x1="12" y1="3" x2="12" y2="10" />
          <line x1="12" y1="13.5" x2="12" y2="21" />
        </>
      )}
      {slug === 'tabletop' && (
        <>
          <polygon points="12,2 19,9 12,22 5,9" />
          <polyline points="5,9 12,12.5 19,9" />
          <line x1="12" y1="2" x2="12" y2="22" />
        </>
      )}
      {slug !== 'terrain' && slug !== 'cosplay' && slug !== 'scifi' && slug !== 'tabletop' && (
        <>
          <polygon points="12,2 20,7 20,17 12,22 4,17 4,7" />
          <polygon points="12,7 16.5,9.8 16.5,14.2 12,17 7.5,14.2 7.5,9.8" />
          <line x1="12" y1="2" x2="12" y2="7" />
          <line x1="20" y1="7" x2="16.5" y2="9.8" />
          <line x1="20" y1="17" x2="16.5" y2="14.2" />
          <line x1="12" y1="22" x2="12" y2="17" />
          <line x1="4" y1="17" x2="7.5" y2="14.2" />
          <line x1="4" y1="7" x2="7.5" y2="9.8" />
        </>
      )}
    </svg>
  );
}

export function ProductMedia({
  product,
  eager = false,
  hoverZoom = false,
  chamfered = false,
  compact = false,
  className = '',
}: ProductMediaProps) {
  const chamferClass = chamfered ? 'clip-chamfer-br' : '';

  if (!product.imageUrl) {
    return (
      <div
        className={`relative flex aspect-[4/3] w-full flex-col items-center justify-center gap-2.5 overflow-hidden bg-[#E1E0C3] p-4 text-center ${chamferClass} ${className}`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 320 240"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <polygon points="210,0 320,0 320,84 250,48" fill="#D5D4B3" />
          <polygon points="0,192 86,240 0,240" fill="#D5D4B3" />
          <line
            x1="196"
            y1="0"
            x2="320"
            y2="98"
            stroke="#8B8A74"
            strokeOpacity="0.55"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <div className="relative z-10 flex flex-col items-center gap-2">
          <CategoryGlyph slug={product.category.slug} />
          {!compact && (
            <span className="text-xs font-semibold text-[#181913]/85">Фото на съёмке</span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative aspect-[4/3] w-full overflow-hidden bg-[#E1E0C3] ${chamferClass} ${className}`}
    >
      <img
        src={product.imageUrl}
        alt={product.title}
        loading={eager ? undefined : 'lazy'}
        fetchPriority={eager ? 'high' : undefined}
        className={`h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          hoverZoom ? 'group-hover:scale-[1.035]' : ''
        }`}
      />
    </div>
  );
}
