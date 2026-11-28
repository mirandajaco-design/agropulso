// Isotipo de AgroPulso: tejido de fique en sarga (una fibra por encima, una por debajo).
// Fibras naturales en tonos de cabuya, con una hebra teñida de achiote.
const N = 5;
const CELL = 8;
const STRIP = 7;
const SIZE = N * CELL - 1;

const HORIZONTAL = ['#D8B877', '#C9A15C', '#D8B877', '#C9A15C', '#D8B877'];
const VERTICAL = ['#E6CF9C', '#B8863F', '#D2452F', '#B8863F', '#E6CF9C'];

export function LogoFique({ size = 30 }: { size?: number }) {
  return (
    <svg
      className="ap-logo"
      width={size}
      height={size}
      viewBox={`-1 -1 ${SIZE + 2} ${SIZE + 2}`}
      role="img"
      aria-label="Tejido de fique"
    >
      <defs>
        <clipPath id="ap-logo-clip">
          <rect x="0" y="0" width={SIZE} height={SIZE} rx="5" />
        </clipPath>
        <pattern id="ap-fibra-h" width="4" height="2" patternUnits="userSpaceOnUse">
          <path d="M0 1 H4" stroke="rgba(90,60,20,0.22)" strokeWidth="0.5" />
        </pattern>
        <pattern id="ap-fibra-v" width="2" height="4" patternUnits="userSpaceOnUse">
          <path d="M1 0 V4" stroke="rgba(90,60,20,0.22)" strokeWidth="0.5" />
        </pattern>
      </defs>
      <g clipPath="url(#ap-logo-clip)">
        <rect x="0" y="0" width={SIZE} height={SIZE} fill="#6B4A22" />
        {HORIZONTAL.map((color, i) => (
          <g key={`h${i}`} className="ap-logo-h" style={{ animationDelay: `${i * 50}ms` }}>
            <rect x="0" y={i * CELL} width={SIZE} height={STRIP} fill={color} />
            <rect x="0" y={i * CELL} width={SIZE} height={STRIP} fill="url(#ap-fibra-h)" />
          </g>
        ))}
        {VERTICAL.map((color, j) => (
          <g key={`v${j}`} className="ap-logo-v" style={{ animationDelay: `${250 + j * 60}ms` }}>
            {Array.from({ length: N }, (_, i) =>
              (i + j) % 2 === 0 ? (
                <g key={i}>
                  <rect x={j * CELL} y={i * CELL - 1} width={STRIP} height={STRIP + 2} fill={color} />
                  <rect x={j * CELL} y={i * CELL - 1} width={STRIP} height={STRIP + 2} fill="url(#ap-fibra-v)" />
                  <rect x={j * CELL} y={i * CELL - 1} width={STRIP} height="1" fill="rgba(60,40,15,0.18)" />
                </g>
              ) : null
            )}
          </g>
        ))}
      </g>
    </svg>
  );
}
