interface LaVacheLogoProps {
  variant?: 'lockup' | 'compact' | 'mark';
  className?: string;
}

export function LaVacheChevron({
  className = 'w-4 h-3.5',
  color = '#141210',
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 36 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M2.5 26L18 2L33.5 26H25.2L18 14.2L10.8 26H2.5Z"
        fill={color}
      />
    </svg>
  );
}

export function LaVacheLogo({
  variant = 'lockup',
  className = '',
}: LaVacheLogoProps) {
  if (variant === 'mark') {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-md bg-[#B5432A] px-1.5 py-1 shadow-2xs border border-[#9E3721] ${className}`}
        aria-label="La Vache"
      >
        <LaVacheChevron className="w-4 h-3" color="#F4E7D3" />
      </span>
    );
  }

  if (variant === 'compact') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md bg-[#B5432A] px-2 py-1 border border-[#9E3721] shadow-2xs select-none ${className}`}
        aria-label="La Vache Motion Systems"
      >
        <span className="font-sans text-xs font-black tracking-tight text-[#F4E7D3] leading-none">
          LA
        </span>
        <LaVacheChevron className="w-3 h-2.5 -mx-0.5" color="#141210" />
        <span className="font-sans text-xs font-black tracking-tight text-[#F4E7D3] leading-none">
          VACHE
        </span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex flex-col items-center justify-center rounded-lg bg-[#B5432A] px-3 py-1.5 border border-[#9E3721] shadow-xs select-none ${className}`}
      aria-label="La Vache Motion Systems"
    >
      <span className="inline-flex items-center gap-1">
        <span className="font-sans text-[13px] font-black tracking-tight text-[#F4E7D3] leading-none">
          LA
        </span>
        <LaVacheChevron className="w-3.5 h-3 -mx-0.5" color="#141210" />
        <span className="font-sans text-[13px] font-black tracking-tight text-[#F4E7D3] leading-none">
          VACHE
        </span>
      </span>
      <span className="mt-0.5 text-[6.5px] font-semibold tracking-[0.28em] text-[#F4E7D3]/90 uppercase leading-none">
        MOTION SYSTEMS
      </span>
    </span>
  );
}
