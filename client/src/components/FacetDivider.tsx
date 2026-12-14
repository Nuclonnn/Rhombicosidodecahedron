interface FacetDividerProps {
  topColor: string;
  bottomColor: string;
  accentColor?: string;
  flip?: boolean;
}

export function FacetDivider({
  topColor,
  bottomColor,
  accentColor = '#FDE844',
  flip = false,
}: FacetDividerProps) {
  return (
    <div
      className="relative h-12 w-full overflow-hidden sm:h-16"
      style={{ backgroundColor: topColor }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1440 80"
        preserveAspectRatio="none"
        className="h-full w-full"
        style={flip ? { transform: 'scaleX(-1)' } : undefined}
      >
        <polygon points="0,80 540,12 1440,56 1440,80" fill={bottomColor} />
        <polyline
          points="0,80 540,12 1440,56"
          fill="none"
          stroke={accentColor}
          strokeWidth="3"
        />
      </svg>
    </div>
  );
}
