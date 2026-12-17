import type { ReactNode } from 'react';

export type BannerAngle = 'right' | 'left' | 'split' | 'wedge';

interface PageBannerProps {
  title: string;
  description?: string;
  aside?: ReactNode;
  backLink?: ReactNode;
  angle?: BannerAngle;
  className?: string;
}

function BannerGeometry({ angle }: { angle: BannerAngle }) {
  if (angle === 'left') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 280"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <polygon points="0,0 76,0 28,280 0,280" fill="#FDE844" className="hidden xl:block" />
        <polygon points="76,0 104,0 50,280 28,280" fill="#C8B72A" className="hidden xl:block" />
        <line
          x1="116"
          y1="0"
          x2="62"
          y2="280"
          stroke="#8B8A74"
          strokeWidth="1.25"
          vectorEffect="non-scaling-stroke"
          className="hidden xl:block"
        />
        <polygon points="1080,0 1440,0 1440,180 1180,280" fill="#22241C" />
        <polygon points="1180,280 1440,180 1440,220 1240,280" fill="#FDE844" className="hidden lg:block" />
        <polygon points="0,0 240,0 170,18 0,28" fill="#FDE844" className="xl:hidden" />
      </svg>
    );
  }

  if (angle === 'split') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 320"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <polygon points="990,0 1440,0 1440,320 1120,320" fill="#22241C" className="hidden lg:block" />
        <polygon points="960,0 990,0 1120,320 1094,320" fill="#C8B72A" className="hidden lg:block" />
        <polygon points="944,0 960,0 1094,320 1080,320" fill="#FDE844" className="hidden lg:block" />
        <line
          x1="930"
          y1="0"
          x2="1066"
          y2="320"
          stroke="#8B8A74"
          strokeWidth="1.25"
          vectorEffect="non-scaling-stroke"
          className="hidden lg:block"
        />
        <polygon points="1120,0 1440,0 1440,28 1190,14" fill="#FDE844" className="lg:hidden" />
      </svg>
    );
  }

  if (angle === 'wedge') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 280"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <polygon points="1080,0 1440,0 1440,190 1180,280" fill="#FDE844" className="hidden lg:block" />
        <polygon points="1180,280 1440,190 1440,280" fill="#C8B72A" className="hidden lg:block" />
        <polygon points="0,210 180,280 0,280" fill="#22241C" className="hidden lg:block" />
        <polyline
          points="1064,0 1164,280"
          fill="none"
          stroke="#8B8A74"
          strokeWidth="1.25"
          vectorEffect="non-scaling-stroke"
          className="hidden lg:block"
        />
        <polygon points="1140,0 1440,0 1440,30 1210,16" fill="#FDE844" className="lg:hidden" />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 300"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <polygon points="1010,0 1440,0 1440,210 1140,300" fill="#FDE844" className="hidden lg:block" />
      <polygon points="1140,300 1440,210 1440,300" fill="#C8B72A" className="hidden lg:block" />
      <polyline
        points="994,0 1124,300"
        fill="none"
        stroke="#8B8A74"
        strokeWidth="1.25"
        vectorEffect="non-scaling-stroke"
        className="hidden lg:block"
      />
      <polygon points="0,0 90,0 32,300 0,300" fill="#22241C" className="hidden lg:block" />
      <polygon points="1120,0 1440,0 1440,30 1200,14" fill="#FDE844" className="lg:hidden" />
      <polygon points="1200,14 1440,30 1440,46 1240,28" fill="#C8B72A" className="lg:hidden" />
    </svg>
  );
}

export function PageBanner({
  title,
  description,
  aside,
  backLink,
  angle = 'right',
  className = '',
}: PageBannerProps) {
  return (
    <section
      className={`relative overflow-hidden bg-[#181913] pt-8 pb-10 text-[#F5F4EA] sm:pt-12 sm:pb-12 ${className}`}
    >
      <BannerGeometry angle={angle} />

      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 sm:px-6">
        {backLink && <div className="mb-4">{backLink}</div>}
        <div className="grid items-end gap-8 lg:grid-cols-12">
          <div className={aside ? 'min-w-0 lg:col-span-7' : 'min-w-0 lg:col-span-9'}>
            <h1 className="font-display text-[clamp(1.85rem,4vw,3.1rem)] leading-[1.03] font-bold text-[#F5F4EA]">
              {title}
            </h1>
            {description && (
              <p className="mt-4 max-w-[58ch] text-sm leading-relaxed text-[#E1E0C3] sm:text-base">
                {description}
              </p>
            )}
          </div>
          {aside && <div className="min-w-0 lg:col-span-5">{aside}</div>}
        </div>
      </div>
    </section>
  );
}
