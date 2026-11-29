import { useMemo, useState } from 'react';
import type { AgriculturalProduct, HistoricalPoint, MarketSector } from '../types/market.ts';
import { formatCurrency, formatPct } from '../utils/formatters.ts';
import { SECTOR_THEME } from '../utils/sectorTheme.ts';

export type ChartTimeframe = '1M' | '3M' | '6M' | '1A' | '3A';

interface HistoricalPriceChartProps {
  sector?: MarketSector;
  product: AgriculturalProduct;
  compareProduct?: AgriculturalProduct | null;
  timeframe: ChartTimeframe;
  height?: number;
  showSeasonalAvg?: boolean;
  channelFilter?: 'all' | 'wholesale' | 'retail';
  unitScale?: 'kg' | 'libra';
}

export function getSeriesForTimeframe(
  product: AgriculturalProduct,
  timeframe: ChartTimeframe
): HistoricalPoint[] {
  // Solo datos oficiales: sin serie mensual del SIPSA no se dibuja nada.
  if (!product.realHistory) return [];
  if (timeframe === '1M') return product.monthlyHistory.slice(-2);
  if (timeframe === '3M') return product.monthlyHistory.slice(-4);
  if (timeframe === '6M') return product.monthlyHistory.slice(-6);
  if (timeframe === '1A') return product.monthlyHistory.slice(-12);
  return product.monthlyHistory;
}

export function HistoricalPriceChart({
  sector = 'mayorista',
  product,
  compareProduct = null,
  timeframe,
  height = 290,
  showSeasonalAvg = true,
  channelFilter = 'all',
  unitScale = 'kg',
}: HistoricalPriceChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const scale = unitScale === 'libra' ? 0.5 : 1;
  const theme = SECTOR_THEME[sector];
  const isConsumer = sector === 'consumidor';
  const isTendero = sector === 'tendero';
  const primaryColorHex = theme.primaryChartHex;
  const retailStrokeHex = isConsumer ? primaryColorHex : '#0f172a';
  const wholesaleLabel = isTendero ? 'Compra' : 'Mayorista';
  const retailLabel = isConsumer
    ? 'Precio hogar'
    : isTendero
      ? 'Venta sug.'
      : 'Consumidor';

  const showWholesale = channelFilter === 'all' || channelFilter === 'wholesale';
  const showRetail = channelFilter === 'all' || channelFilter === 'retail';

  const series = useMemo(
    () =>
      getSeriesForTimeframe(product, timeframe).map((pt) => ({
        ...pt,
        wholesale: Math.round(pt.wholesale * scale),
        retail: Math.round(pt.retail * scale),
        seasonalAvgWholesale: Math.round(pt.seasonalAvgWholesale * scale),
      })),
    [product, timeframe, scale]
  );

  const compareSeries = useMemo(
    () =>
      compareProduct
        ? getSeriesForTimeframe(compareProduct, timeframe).map((pt) => ({
            ...pt,
            wholesale: Math.round(pt.wholesale * scale),
            retail: Math.round(pt.retail * scale),
            seasonalAvgWholesale: Math.round(pt.seasonalAvgWholesale * scale),
          }))
        : null,
    [compareProduct, timeframe, scale]
  );

  const width = 760;
  const padLeft = 58;
  const padRight = 22;
  const padTop = 20;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const { minY, maxY, yTicks } = useMemo(() => {
    const vals: number[] = [];
    for (const pt of series) {
      if (showWholesale) vals.push(pt.wholesale);
      if (showRetail) vals.push(pt.retail);
      if (showSeasonalAvg && !compareSeries && showWholesale) {
        vals.push(pt.seasonalAvgWholesale);
      }
    }
    if (compareSeries) {
      for (const pt of compareSeries) {
        if (showWholesale) vals.push(pt.wholesale);
        if (showRetail) vals.push(pt.retail);
      }
    }
    const rawMin = Math.min(...vals);
    const rawMax = Math.max(...vals);
    const span = Math.max(400, rawMax - rawMin);
    const lo = Math.max(0, Math.floor((rawMin - span * 0.12) / 100) * 100);
    const hi = Math.ceil((rawMax + span * 0.12) / 100) * 100;
    const ticks: number[] = [];
    const step = (hi - lo) / 4;
    for (let i = 0; i <= 4; i++) {
      ticks.push(Math.round((lo + step * i) / 50) * 50);
    }
    return { minY: lo, maxY: hi, yTicks: ticks };
  }, [series, compareSeries, showSeasonalAvg, showWholesale, showRetail]);

  const xAt = (idx: number) => {
    if (series.length <= 1) return padLeft;
    return padLeft + (idx / (series.length - 1)) * plotW;
  };

  const yAt = (val: number) => {
    if (maxY === minY) return padTop + plotH / 2;
    return padTop + plotH - ((val - minY) / (maxY - minY)) * plotH;
  };

  const buildPath = (pts: HistoricalPoint[], accessor: (p: HistoricalPoint) => number) =>
    pts
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(accessor(pt)).toFixed(1)}`)
      .join(' ');

  const wholesalePath = buildPath(series, (p) => p.wholesale);
  const retailPath = buildPath(series, (p) => p.retail);
  const seasonalPath = buildPath(series, (p) => p.seasonalAvgWholesale);
  const wholesaleAreaPath =
    series.length > 1
      ? `${wholesalePath} L ${xAt(series.length - 1).toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${xAt(0).toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const compareWholesalePath = compareSeries
    ? buildPath(compareSeries, (p) => p.wholesale)
    : '';
  const compareRetailPath = compareSeries
    ? buildPath(compareSeries, (p) => p.retail)
    : '';

  const activeIndex =
    hoverIdx !== null && hoverIdx >= 0 && hoverIdx < series.length
      ? hoverIdx
      : null;
  const activePt = activeIndex !== null ? series[activeIndex] : null;
  const activeComparePt =
    activeIndex !== null && compareSeries ? compareSeries[activeIndex] : null;

  const xLabelIndices = useMemo(() => {
    if (series.length <= 6) return series.map((_, i) => i);
    const step = Math.ceil((series.length - 1) / 5);
    const indices: number[] = [];
    for (let i = 0; i < series.length; i += step) {
      indices.push(i);
    }
    if (indices[indices.length - 1] !== series.length - 1) {
      indices.push(series.length - 1);
    }
    return indices;
  }, [series]);

  const handleTouchInteraction = (e: React.TouchEvent<SVGSVGElement>) => {
    const touch = e.touches[0];
    if (!touch || series.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((touch.clientX - rect.left) / Math.max(1, rect.width)) * width;
    const clampedX = Math.max(padLeft, Math.min(width - padRight, relX));
    const ratio = (clampedX - padLeft) / Math.max(1, plotW);
    const idx = Math.round(ratio * Math.max(0, series.length - 1));
    setHoverIdx(Math.max(0, Math.min(series.length - 1, idx)));
  };

  if (series.length === 0) {
    return (
      <div className="ap-sin-dato-bloque" style={{ minHeight: Math.min(height, 180) }}>
        <strong>Sin historial oficial</strong>
        <span>
          {product.name} no aparece en los boletines mensuales del SIPSA-DANE. Solo mostramos su precio de esta semana.
        </span>
      </div>
    );
  }

  return (
    <div className="relative select-none">
      {/* Legend strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 mb-3 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
          {showWholesale && (
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
              <span
                className="w-3 h-0.5 inline-block"
                style={{ backgroundColor: primaryColorHex }}
              />
              {product.name} · {wholesaleLabel}
            </span>
          )}
          {showRetail && (
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
              <span
                className="w-3 h-0.5 inline-block"
                style={{ backgroundColor: retailStrokeHex }}
              />
              {product.name} · {retailLabel}
            </span>
          )}
          {showSeasonalAvg && !compareSeries && showWholesale && (
            <span className="inline-flex items-center gap-1.5 text-amber-700">
              <span className="w-3 h-0 border-t-2 border-dashed border-amber-600 inline-block" />
              Prom. estacional
            </span>
          )}
          {compareProduct && (
            <>
              {showWholesale && (
                <span className="inline-flex items-center gap-1.5 font-medium text-violet-700">
                  <span className="w-3 h-0.5 bg-violet-600 inline-block" />
                  {compareProduct.name} · {wholesaleLabel}
                </span>
              )}
              {showRetail && (
                <span className="inline-flex items-center gap-1.5 font-medium text-indigo-700">
                  <span className="w-3 h-0 border-t-2 border-dotted border-indigo-600 inline-block" />
                  {compareProduct.name} · {retailLabel}
                </span>
              )}
            </>
          )}
        </div>
        <span className="font-mono text-[11px] text-slate-500">
          {unitScale === 'libra' ? 'COP / lb (500 g)' : 'COP / kg'}
        </span>
      </div>

      {/* Mobile Touch Readout Strip (prevents tooltip overflow on narrow viewports) */}
      {activeIndex !== null && activePt ? (
        <div className="sm:hidden mb-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-medium text-slate-600">
            {activePt.label} ({activePt.date})
          </span>
          <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
            {showWholesale && (
              <span className={`${theme.textClass} font-semibold`}>
                {isTendero ? 'Comp:' : 'May:'} {formatCurrency(activePt.wholesale)}
              </span>
            )}
            {showRetail && (
              <span className={`${isConsumer ? theme.textClass : 'text-slate-900'} font-semibold`}>
                {isConsumer ? 'Hogar:' : isTendero ? 'Venta:' : 'Cons:'} {formatCurrency(activePt.retail)}
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className="sm:hidden mb-2 text-[11px] text-slate-400">
          Toca o desliza sobre la gráfica para ver el valor exacto por fecha
        </div>
      )}

      {/* SVG Plot */}
      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto overflow-visible touch-pan-y"
          onMouseLeave={() => setHoverIdx(null)}
          onTouchStart={handleTouchInteraction}
          onTouchMove={handleTouchInteraction}
        >
          <defs>
            <linearGradient id={`w-fill-${product.id}-${sector}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={primaryColorHex} stopOpacity="0.14" />
              <stop offset="100%" stopColor={primaryColorHex} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal gridlines + Y labels */}
          {yTicks.map((tick, i) => {
            const y = yAt(tick);
            return (
              <g key={i}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 font-mono text-[11px] tabular-nums"
                >
                  ${Math.round(tick).toLocaleString('es-CO')}
                </text>
              </g>
            );
          })}

          {/* X-axis labels */}
          {xLabelIndices.map((idx) => (
            <text
              key={idx}
              x={xAt(idx)}
              y={height - 8}
              textAnchor={
                idx === 0
                  ? 'start'
                  : idx === series.length - 1
                    ? 'end'
                    : 'middle'
              }
              className="fill-slate-500 font-mono text-[11px]"
            >
              {series[idx].label}
            </text>
          ))}

          {/* Area under primary series */}
          {!compareSeries && showWholesale && wholesaleAreaPath && (
            <path d={wholesaleAreaPath} fill={`url(#w-fill-${product.id}-${sector})`} />
          )}

          {/* Seasonal Average dashed */}
          {showSeasonalAvg && !compareSeries && showWholesale && (
            <path
              d={seasonalPath}
              fill="none"
              stroke="#d97706"
              strokeWidth={1.5}
              strokeDasharray="5 4"
            />
          )}

          {/* Retail & Wholesale lines */}
          {showRetail && (
            <path
              d={retailPath}
              fill="none"
              stroke={retailStrokeHex}
              strokeWidth={2.25}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {showWholesale && (
            <path
              d={wholesalePath}
              fill="none"
              stroke={primaryColorHex}
              strokeWidth={2.25}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Comparison lines */}
          {compareSeries && (
            <>
              {showRetail && (
                <path
                  d={compareRetailPath}
                  fill="none"
                  stroke="#4f46e5"
                  strokeWidth={2}
                  strokeDasharray="3 3"
                />
              )}
              {showWholesale && (
                <path
                  d={compareWholesalePath}
                  fill="none"
                  stroke="#7c3aed"
                  strokeWidth={2}
                />
              )}
            </>
          )}

          {/* Active hover crosshair and dots */}
          {activeIndex !== null && activePt && (
            <g>
              <line
                x1={xAt(activeIndex)}
                y1={padTop}
                x2={xAt(activeIndex)}
                y2={padTop + plotH}
                stroke="#94a3b8"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              {showRetail && (
                <circle
                  cx={xAt(activeIndex)}
                  cy={yAt(activePt.retail)}
                  r={4.5}
                  fill={retailStrokeHex}
                  stroke="#ffffff"
                  strokeWidth={2}
                />
              )}
              {showWholesale && (
                <circle
                  cx={xAt(activeIndex)}
                  cy={yAt(activePt.wholesale)}
                  r={4.5}
                  fill={primaryColorHex}
                  stroke="#ffffff"
                  strokeWidth={2}
                />
              )}
              {activeComparePt && showRetail && (
                <circle
                  cx={xAt(activeIndex)}
                  cy={yAt(activeComparePt.retail)}
                  r={4}
                  fill="#4f46e5"
                  stroke="#ffffff"
                  strokeWidth={2}
                />
              )}
              {activeComparePt && showWholesale && (
                <circle
                  cx={xAt(activeIndex)}
                  cy={yAt(activeComparePt.wholesale)}
                  r={4}
                  fill="#7c3aed"
                  stroke="#ffffff"
                  strokeWidth={2}
                />
              )}
            </g>
          )}

          {/* Interactive hover columns */}
          {series.map((_, idx) => {
            const colWidth = plotW / Math.max(1, series.length - 1);
            const x =
              idx === 0
                ? padLeft
                : xAt(idx) - colWidth / 2;
            const w =
              idx === 0 || idx === series.length - 1
                ? colWidth / 2
                : colWidth;
            return (
              <rect
                key={idx}
                x={x}
                y={padTop}
                width={Math.max(4, w)}
                height={plotH}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoverIdx(idx)}
                onClick={() => setHoverIdx(idx)}
              />
            );
          })}
        </svg>

        {/* Desktop Tooltip box */}
        {activeIndex !== null && activePt && (
          <div
            className="hidden sm:block pointer-events-none absolute top-2 z-10 bg-white border border-slate-200 rounded-lg shadow-sm px-3 py-2 text-xs min-w-[220px]"
            style={{
              left:
                activeIndex > series.length * 0.62
                  ? 'auto'
                  : `${Math.min(68, (activeIndex / Math.max(1, series.length - 1)) * 82 + 8)}%`,
              right:
                activeIndex > series.length * 0.62
                  ? `${Math.max(4, 100 - (activeIndex / Math.max(1, series.length - 1)) * 90)}%`
                  : 'auto',
            }}
          >
            <div className="font-mono text-[11px] text-slate-500 mb-1.5 border-b border-slate-100 pb-1">
              {activePt.label} ({activePt.date})
            </div>
            <div className="space-y-1">
              {showRetail && (
                <div className="flex items-center justify-between gap-4">
                  <span className={`${isConsumer ? theme.textClass : 'text-slate-600'} truncate max-w-[130px]`}>
                    {compareProduct ? `${product.name} ${isConsumer ? 'Hogar' : 'Cons.'}:` : `${retailLabel}:`}
                  </span>
                  <span className={`font-mono font-semibold ${isConsumer ? theme.textClass : 'text-slate-900'} tabular-nums`}>
                    {formatCurrency(activePt.retail)}
                  </span>
                </div>
              )}
              {showWholesale && (
                <div className="flex items-center justify-between gap-4">
                  <span className={`${theme.textClass} truncate max-w-[130px]`}>
                    {compareProduct ? `${product.name} ${isTendero ? 'Comp.' : 'May.'}:` : `${wholesaleLabel}:`}
                  </span>
                  <span className={`font-mono font-semibold ${theme.textClass} tabular-nums`}>
                    {formatCurrency(activePt.wholesale)}
                  </span>
                </div>
              )}
              {!compareProduct && showWholesale && showRetail && (
                <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-100">
                  <span className="text-slate-500">Brecha canal:</span>
                  <span className="font-mono text-slate-700 tabular-nums">
                    {formatCurrency(activePt.retail - activePt.wholesale)} (
                    {formatPct(
                      ((activePt.retail - activePt.wholesale) /
                        activePt.wholesale) *
                        100
                    )}
                    )
                  </span>
                </div>
              )}
              {activeComparePt && compareProduct && (
                <div className="pt-1 border-t border-slate-100 space-y-1">
                  {showRetail && (
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-indigo-700 truncate max-w-[130px]">
                        {compareProduct.name} {isConsumer ? 'Hogar' : 'Cons.'}:
                      </span>
                      <span className="font-mono font-semibold text-indigo-700 tabular-nums">
                        {formatCurrency(activeComparePt.retail)}
                      </span>
                    </div>
                  )}
                  {showWholesale && (
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-violet-700 truncate max-w-[130px]">
                        {compareProduct.name} {isTendero ? 'Comp.' : 'May.'}:
                      </span>
                      <span className="font-mono font-semibold text-violet-700 tabular-nums">
                        {formatCurrency(activeComparePt.wholesale)}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function PriceSparkline({
  points,
  positiveTrend,
}: {
  points: HistoricalPoint[];
  positiveTrend: boolean;
}) {
  const sliced = points.slice(-14);
  if (sliced.length < 2) return null;
  const vals = sliced.map((p) => p.wholesale);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = Math.max(0.5, max - min);
  const w = 72;
  const h = 24;

  const d = sliced
    .map((pt, i) => {
      const x = (i / (sliced.length - 1)) * w;
      const y = h - 3 - ((pt.wholesale - min) / span) * (h - 6);
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible">
      <path
        d={d}
        fill="none"
        stroke={positiveTrend ? '#dc2626' : '#15803d'}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
