export type FacetVariant =
  | 'dark-to-stone'
  | 'stone-to-dark'
  | 'dark-fold'
  | 'dark-to-slate-left'
  | 'slate-to-dark'
  | 'stone-to-slate'
  | 'dark-rule'
  | 'staff-rule';

interface FacetDividerProps {
  variant: FacetVariant;
  compact?: boolean;
  className?: string;
}

export function FacetDivider({
  variant,
  compact = false,
  className = '',
}: FacetDividerProps) {
  if (variant === 'dark-to-stone') {
    return (
      <div
        aria-hidden="true"
        className={`relative block w-full overflow-hidden leading-none select-none ${className}`}
      >
        <svg
          viewBox="0 0 1440 88"
          preserveAspectRatio="none"
          className={
            compact
              ? 'block h-[24px] w-full sm:h-[32px] lg:h-[38px]'
              : 'block h-[42px] w-full sm:h-[64px] lg:h-[84px]'
          }
        >
          <rect x="0" y="0" width="1440" height="88" fill="#181913" />
          <polygon points="880,10 1440,0 1440,46 980,62" fill="#FDE844" />
          <polygon points="980,62 1440,46 1440,74 1060,82" fill="#C8B72A" />
          <polygon points="0,34 620,68 1060,82 1440,56 1440,88 0,88" fill="#E1E0C3" />
          <polyline
            points="0,24 624,58 1058,72 1440,46"
            fill="none"
            stroke="#8B8A74"
            strokeWidth="1.25"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
    );
  }

  if (variant === 'stone-to-dark') {
    return (
      <div
        aria-hidden="true"
        className={`relative block w-full overflow-hidden leading-none select-none ${className}`}
      >
        <svg
          viewBox="0 0 1440 84"
          preserveAspectRatio="none"
          className={
            compact
              ? 'block h-[24px] w-full sm:h-[30px] lg:h-[36px]'
              : 'block h-[40px] w-full sm:h-[60px] lg:h-[80px]'
          }
        >
          <rect x="0" y="0" width="1440" height="84" fill="#E1E0C3" />
          <polygon points="0,12 420,44 340,66 0,48" fill="#FDE844" />
          <polygon points="0,48 340,66 490,74 0,72" fill="#C8B72A" />
          <polygon points="0,68 490,74 960,26 1440,48 1440,84 0,84" fill="#181913" />
          <polyline
            points="0,58 492,64 958,16 1440,38"
            fill="none"
            stroke="#181913"
            strokeOpacity="0.45"
            strokeWidth="1.25"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
    );
  }

  if (variant === 'dark-fold') {
    return (
      <div
        aria-hidden="true"
        className={`relative block w-full overflow-hidden leading-none select-none ${className}`}
      >
        <svg
          viewBox="0 0 1440 68"
          preserveAspectRatio="none"
          className="block h-[34px] w-full sm:h-[52px] lg:h-[64px]"
        >
          <rect x="0" y="0" width="1440" height="68" fill="#181913" />
          <polygon points="0,28 520,10 1040,48 1440,22 1440,68 0,68" fill="#22241C" />
          <polygon points="520,10 740,26 700,36 500,20" fill="#FDE844" />
          <polygon points="740,26 1040,48 1010,56 700,36" fill="#C8B72A" />
          <polyline
            points="0,38 520,20 1040,58 1440,32"
            fill="none"
            stroke="#8B8A74"
            strokeWidth="1.25"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
    );
  }

  if (variant === 'dark-to-slate-left') {
    return (
      <div
        aria-hidden="true"
        className={`relative block w-full overflow-hidden leading-none select-none ${className}`}
      >
        <svg
          viewBox="0 0 1440 72"
          preserveAspectRatio="none"
          className="block h-[36px] w-full sm:h-[54px] lg:h-[68px]"
        >
          <rect x="0" y="0" width="1440" height="72" fill="#181913" />
          <polygon points="0,6 480,38 410,54 0,34" fill="#FDE844" />
          <polygon points="0,34 410,54 540,62 0,58" fill="#C8B72A" />
          <polygon points="0,56 540,62 1120,18 1440,32 1440,72 0,72" fill="#22241C" />
          <polyline
            points="0,46 542,52 1118,8 1440,22"
            fill="none"
            stroke="#8B8A74"
            strokeWidth="1.25"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
    );
  }

  if (variant === 'slate-to-dark') {
    return (
      <div
        aria-hidden="true"
        className={`relative block w-full overflow-hidden leading-none select-none ${className}`}
      >
        <svg
          viewBox="0 0 1440 64"
          preserveAspectRatio="none"
          className="block h-[32px] w-full sm:h-[48px] lg:h-[60px]"
        >
          <rect x="0" y="0" width="1440" height="64" fill="#22241C" />
          <polygon points="960,8 1440,0 1440,34 1030,44" fill="#FDE844" />
          <polygon points="1030,44 1440,34 1440,54 1110,58" fill="#C8B72A" />
          <polygon points="0,24 680,50 1110,58 1440,40 1440,64 0,64" fill="#181913" />
          <polyline
            points="0,14 682,40 1108,48 1440,30"
            fill="none"
            stroke="#8B8A74"
            strokeWidth="1.25"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
    );
  }

  if (variant === 'stone-to-slate') {
    return (
      <div
        aria-hidden="true"
        className={`relative block w-full overflow-hidden leading-none select-none ${className}`}
      >
        <svg
          viewBox="0 0 1440 72"
          preserveAspectRatio="none"
          className="block h-[36px] w-full sm:h-[54px] lg:h-[68px]"
        >
          <rect x="0" y="0" width="1440" height="72" fill="#E1E0C3" />
          <polygon points="980,10 1440,0 1440,38 1060,50" fill="#FDE844" />
          <polygon points="1060,50 1440,38 1440,58 1140,64" fill="#C8B72A" />
          <polygon points="0,42 520,18 1140,64 1440,46 1440,72 0,72" fill="#22241C" />
          <polyline
            points="0,32 520,8 1140,54 1440,36"
            fill="none"
            stroke="#181913"
            strokeOpacity="0.4"
            strokeWidth="1.25"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
    );
  }

  if (variant === 'staff-rule') {
    return (
      <div className={`flex h-[3px] w-full ${className}`} aria-hidden="true">
        <span className="h-full w-28 bg-[#181913] sm:w-44" />
        <span className="h-full w-12 bg-[#8B8A74]" />
        <span className="h-full flex-1 bg-[#181913]/20" />
      </div>
    );
  }

  return (
    <div className={`flex h-[3px] w-full ${className}`} aria-hidden="true">
      <span className="h-full w-28 bg-[#FDE844] sm:w-40" />
      <span className="h-full w-10 bg-[#C8B72A] sm:w-16" />
      <span className="h-full flex-1 bg-[#8B8A74]/40" />
    </div>
  );
}
