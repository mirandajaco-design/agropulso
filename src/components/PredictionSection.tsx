import { useMemo, useState } from 'react';
import { LineChart, Info } from 'lucide-react';
import type { AgriculturalProduct, MarketSector } from '../types/market.ts';
import { formatCurrency, formatPct, formatSpreadPct } from '../utils/formatters.ts';
import { compute7DayForecast } from '../utils/linearRegression.ts';
import { SECTOR_THEME } from '../utils/sectorTheme.ts';
import {
  MinimizeWindowButton,
  useWindowMinimized,
} from './WindowControls.tsx';

interface PredictionSectionProps {
  sector?: MarketSector;
  products: AgriculturalProduct[];
  selectedProduct: AgriculturalProduct;
  onSelectProduct: (id: string) => void;
  unitScale?: 'kg' | 'libra';
}

interface ChartPointItem {
  label: string;
  date: string;
  wholesale: number;
  retail: number;
  isForecast: boolean;
  wholesaleLow?: number;
  wholesaleHigh?: number;
}

export function PredictionSection({
  sector = 'mayorista',
  products,
  selectedProduct,
  onSelectProduct,
  unitScale = 'kg',
}: PredictionSectionProps) {
  if (sector === 'consumidor') return null;
  const isMayorista = sector === 'mayorista';
  const theme = SECTOR_THEME[sector];
  const [minimized, toggleMinimized] = useWindowMinimized('prediction_7d');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [channelView, setChannelView] = useState<'all' | 'wholesale' | 'retail'>('all');
  const scale = unitScale === 'libra' ? 0.5 : 1;
  const unitSuffix = unitScale === 'libra' ? '/lb' : '/kg';

  const forecast = useMemo(
    () =>
      compute7DayForecast(
        selectedProduct.dailyHistory,
        selectedProduct.wholesalePrice,
        selectedProduct.retailPrice
      ),
    [
      selectedProduct.dailyHistory,
      selectedProduct.wholesalePrice,
      selectedProduct.retailPrice,
    ]
  );

  // Combine last 15 days of history + 7 days of forecast
  const combinedPoints = useMemo<ChartPointItem[]>(() => {
    const recentHistory = selectedProduct.dailyHistory.slice(-15).map((pt) => ({
      label: pt.label,
      date: pt.date,
      wholesale: Math.round(pt.wholesale * scale),
      retail: Math.round(pt.retail * scale),
      isForecast: false,
    }));

    const projected = forecast.points.map((fp) => ({
      label: fp.label,
      date: fp.date,
      wholesale: Math.round(fp.wholesale * scale),
      retail: Math.round(fp.retail * scale),
      isForecast: true,
      wholesaleLow: Math.round(fp.wholesaleLow * scale),
      wholesaleHigh: Math.round(fp.wholesaleHigh * scale),
    }));

    return [...recentHistory, ...projected];
  }, [selectedProduct.dailyHistory, forecast.points, scale]);

  const splitIndex = 14; // index of "Hoy" (last historical point)

  const showWholesale = channelView === 'all' || channelView === 'wholesale';
  const showRetail = channelView === 'all' || channelView === 'retail';

  const width = 760;
  const height = 270;
  const padLeft = 62;
  const padRight = 22;
  const padTop = 22;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const { minY, maxY, yTicks } = useMemo(() => {
    const vals: number[] = [];
    for (const pt of combinedPoints) {
      if (showWholesale) {
        vals.push(pt.wholesale);
        if (pt.wholesaleLow !== undefined) vals.push(pt.wholesaleLow);
        if (pt.wholesaleHigh !== undefined) vals.push(pt.wholesaleHigh);
      }
      if (showRetail) vals.push(pt.retail);
    }
    const rawMin = Math.min(...vals);
    const rawMax = Math.max(...vals);
    const span = Math.max(400, rawMax - rawMin);
    const lo = Math.max(0, Math.floor((rawMin - span * 0.14) / 100) * 100);
    const hi = Math.ceil((rawMax + span * 0.14) / 100) * 100;
    const ticks: number[] = [];
    const step = (hi - lo) / 4;
    for (let i = 0; i <= 4; i++) {
      ticks.push(Math.round((lo + step * i) / 50) * 50);
    }
    return { minY: lo, maxY: hi, yTicks: ticks };
  }, [combinedPoints, showWholesale, showRetail]);

  const xAt = (idx: number) =>
    padLeft + (idx / Math.max(1, combinedPoints.length - 1)) * plotW;

  const yAt = (val: number) =>
    maxY === minY
      ? padTop + plotH / 2
      : padTop + plotH - ((val - minY) / (maxY - minY)) * plotH;

  const histPoints = combinedPoints.slice(0, splitIndex + 1);
  const projPoints = combinedPoints.slice(splitIndex); // starts at Hoy for continuous join

  const buildPath = (
    pts: ChartPointItem[],
    startIdx: number,
    accessor: (p: ChartPointItem) => number
  ) =>
    pts
      .map(
        (pt, i) =>
          `${i === 0 ? 'M' : 'L'} ${xAt(startIdx + i).toFixed(1)} ${yAt(accessor(pt)).toFixed(1)}`
      )
      .join(' ');

  const histWholesalePath = buildPath(histPoints, 0, (p) => p.wholesale);
  const histRetailPath = buildPath(histPoints, 0, (p) => p.retail);
  const projWholesalePath = buildPath(projPoints, splitIndex, (p) => p.wholesale);
  const projRetailPath = buildPath(projPoints, splitIndex, (p) => p.retail);

  // Confidence band polygon for wholesale forecast
  const confidenceAreaPath = useMemo(() => {
    const forecastOnly = combinedPoints.slice(splitIndex);
    if (forecastOnly.length < 2) return '';
    const upper = forecastOnly.map((pt, i) => {
      const val = pt.wholesaleHigh ?? pt.wholesale;
      return `${i === 0 ? 'M' : 'L'} ${xAt(splitIndex + i).toFixed(1)} ${yAt(val).toFixed(1)}`;
    });
    const lower = [...forecastOnly].reverse().map((pt, revIdx) => {
      const idx = splitIndex + (forecastOnly.length - 1 - revIdx);
      const val = pt.wholesaleLow ?? pt.wholesale;
      return `L ${xAt(idx).toFixed(1)} ${yAt(val).toFixed(1)}`;
    });
    return `${upper.join(' ')} ${lower.join(' ')} Z`;
  }, [combinedPoints, minY, maxY]);

  // Regression line overlay across the 15 historical points
  const regressionFitPath = useMemo(() => {
    const n = selectedProduct.dailyHistory.length;
    const startOffset = Math.max(0, n - 15);
    const { slope, intercept } = forecast.wholesaleModel;
    const x0 = xAt(0);
    const y0 = yAt((intercept + slope * startOffset) * scale);
    const x1 = xAt(splitIndex);
    const y1 = yAt((intercept + slope * (n - 1)) * scale);
    return `M ${x0.toFixed(1)} ${y0.toFixed(1)} L ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }, [selectedProduct.dailyHistory.length, forecast.wholesaleModel, minY, maxY, scale]);

  const activePoint =
    hoverIdx !== null && hoverIdx >= 0 && hoverIdx < combinedPoints.length
      ? combinedPoints[hoverIdx]
      : null;

  const slopeSign = forecast.wholesaleModel.slope >= 0 ? '+' : '';
  const r2Pct = Math.round(forecast.wholesaleModel.rSquared * 100);

  const handleTouchInteraction = (e: React.TouchEvent<SVGSVGElement>) => {
    const touch = e.touches[0];
    if (!touch || combinedPoints.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((touch.clientX - rect.left) / Math.max(1, rect.width)) * width;
    const clampedX = Math.max(padLeft, Math.min(width - padRight, relX));
    const ratio = (clampedX - padLeft) / Math.max(1, plotW);
    const idx = Math.round(ratio * Math.max(0, combinedPoints.length - 1));
    setHoverIdx(Math.max(0, Math.min(combinedPoints.length - 1, idx)));
  };

  return (
    <section className={`bg-white border border-slate-200 rounded-xl p-4 sm:p-5 ${minimized ? '' : 'space-y-5'} ${theme.sectionBorderClass}`}>
      {/* Header */}
      <div className={`flex flex-col lg:flex-row lg:items-start justify-between gap-3 sm:gap-4 ${minimized ? '' : 'border-b border-slate-100 pb-4'}`}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className={`text-xs font-medium ${theme.textClass} inline-flex items-center gap-1.5`}>
              <LineChart className="w-3.5 h-3.5 shrink-0" />
              {isMayorista
                ? 'Modelo estadístico · Regresión lineal simple (30 días)'
                : 'Planeación de surtido · Tendencia de próximos 7 días'}
            </div>
            <h2 className="text-base font-semibold text-slate-900 mt-0.5">
              {isMayorista
                ? `Predicción de precios a 7 días — ${selectedProduct.name}`
                : `Proyección de compra y margen a 7 días — ${selectedProduct.name}`}
            </h2>
          </div>
          <div className="lg:hidden shrink-0">
            <MinimizeWindowButton
              minimized={minimized}
              onToggle={toggleMinimized}
              title="Predicción a 7 días"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
          {minimized ? (
            <span className={`font-mono text-xs font-semibold tabular-nums ${theme.textClass}`}>
              Día 7 est.: {formatCurrency(forecast.projectedWholesale7d * scale)}
              {unitSuffix} ({formatPct(forecast.expectedChangeWholesalePct)})
            </span>
          ) : (
            <>
          <div className="flex items-center gap-2 min-w-0">
            <label
              htmlFor="prediction-product-select"
              className="text-xs text-slate-500 whitespace-nowrap shrink-0"
            >
              Producto:
            </label>
            <select
              id="prediction-product-select"
              value={selectedProduct.id}
              onChange={(e) => onSelectProduct(e.target.value)}
              className={`flex-1 sm:flex-initial min-w-0 max-w-full min-h-[38px] px-2.5 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-900 ${theme.ringFocusClass}`}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 sm:flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'all', label: 'Ambos' },
                { id: 'wholesale', label: isMayorista ? 'Mayorista' : 'Compra' },
                { id: 'retail', label: isMayorista ? 'Consumidor' : 'Venta' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setChannelView(opt.id)}
                className={`px-2.5 py-1.5 min-h-[34px] text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  channelView === opt.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
            </>
          )}

          <div className="hidden lg:block shrink-0">
            <MinimizeWindowButton
              minimized={minimized}
              onToggle={toggleMinimized}
              title="Predicción a 7 días"
            />
          </div>
        </div>
      </div>

      {!minimized && (
        <>
      {/* KPI Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className={`p-3.5 rounded-lg border ${theme.softCardClass}`}>
          <div className="text-xs text-slate-600">
            {isMayorista ? 'Mayorista estimado (Día 7)' : 'Costo compra est. (Día 7)'}
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className={`font-mono text-lg font-semibold ${theme.textClass} tabular-nums`}>
              {formatCurrency(forecast.projectedWholesale7d * scale)}
            </span>
            <span
              className={`font-mono text-xs font-semibold tabular-nums ${
                forecast.expectedChangeWholesalePct > 0
                  ? 'text-rose-700'
                  : 'text-emerald-700'
              }`}
            >
              {formatPct(forecast.expectedChangeWholesalePct)}
            </span>
          </div>
          <div className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
            Hoy: {formatCurrency(selectedProduct.wholesalePrice * scale)}
            {unitSuffix}
          </div>
        </div>

        <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/70">
          <div className="text-xs text-slate-500">
            {isMayorista ? 'Consumidor estimado (Día 7)' : 'Venta sugerida (Día 7)'}
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
              {formatCurrency(forecast.projectedRetail7d * scale)}
            </span>
            <span
              className={`font-mono text-xs font-semibold tabular-nums ${
                forecast.expectedChangeRetailPct > 0
                  ? 'text-rose-700'
                  : 'text-emerald-700'
              }`}
            >
              {formatPct(forecast.expectedChangeRetailPct)}
            </span>
          </div>
          <div className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
            Hoy: {formatCurrency(selectedProduct.retailPrice * scale)}
            {unitSuffix}
          </div>
        </div>

        {isMayorista ? (
          <>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/70">
              <div className="text-xs text-slate-500">Pendiente diaria (m)</div>
              <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums mt-1">
                {slopeSign}
                {Math.round(forecast.wholesaleModel.slope * scale).toLocaleString('es-CO')}
                <span className="text-xs font-normal text-slate-500"> COP/día</span>
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {forecast.wholesaleModel.slope > 8
                  ? 'Tendencia alcista'
                  : forecast.wholesaleModel.slope < -8
                    ? 'Tendencia bajista'
                    : 'Trayectoria estable'}
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/70">
              <div className="text-xs text-slate-500">Ajuste lineal (R²)</div>
              <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums mt-1">
                {r2Pct}%
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {r2Pct >= 65
                  ? 'Tendencia direccional clara'
                  : 'Alta oscilación de corto plazo'}
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/70">
              <div className="text-xs text-slate-500">Margen bruto est. (Día 7)</div>
              <div className={`font-mono text-lg font-semibold ${theme.textClass} tabular-nums mt-1`}>
                +{formatCurrency((forecast.projectedRetail7d - forecast.projectedWholesale7d) * scale)}
                <span className="text-xs font-normal text-slate-500">{unitSuffix}</span>
              </div>
              <div className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                +{formatSpreadPct(forecast.projectedWholesale7d, forecast.projectedRetail7d).toFixed(0)}% sobre costo
              </div>
            </div>

            <div className={`p-3.5 rounded-lg border ${theme.softCardClass}`}>
              <div className="text-xs text-slate-600">Sugerencia de surtido</div>
              <div className={`text-sm font-semibold ${theme.textDarkClass} mt-1.5`}>
                {forecast.expectedChangeWholesalePct > 1.5
                  ? 'Conviene surtir pronto'
                  : forecast.expectedChangeWholesalePct < -1.5
                    ? 'Esperar posible baja'
                    : 'Surtido regular'}
              </div>
              <div className="text-xs text-slate-600 mt-0.5">
                {forecast.expectedChangeWholesalePct > 1.5
                  ? 'Costo con presión al alza'
                  : forecast.expectedChangeWholesalePct < -1.5
                    ? 'Mayor oferta entrando en plaza'
                    : 'Sin cambios bruscos esperados'}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Chart + 7-day table split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-4">
              {showWholesale && (
                <>
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                    <span
                      className="w-3 h-0.5 inline-block"
                      style={{ backgroundColor: theme.primaryChartHex }}
                    />
                    {isMayorista ? 'Mayorista real' : 'Compra real'}
                  </span>
                  <span className={`inline-flex items-center gap-1.5 font-medium ${theme.textClass}`}>
                    <span
                      className="w-3 h-0 border-t-2 border-dashed inline-block"
                      style={{ borderColor: theme.primaryChartHex }}
                    />
                    Proyección 7d ({isMayorista ? 'Mayorista' : 'Compra'})
                  </span>
                </>
              )}
              {showRetail && (
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                  <span className="w-3 h-0 border-t-2 border-dashed border-slate-800 inline-block" />
                  {isMayorista ? 'Consumidor real / proyectado' : 'Venta real / proyectada'}
                </span>
              )}
            </div>
            <span className="font-mono text-xs text-slate-500">
              {unitScale === 'libra' ? 'COP / lb (500 g)' : 'COP / kg'}
            </span>
          </div>

          {hoverIdx !== null && activePoint ? (
            <div className="sm:hidden mb-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-medium text-slate-600">
                {activePoint.label} · {activePoint.isForecast ? 'Proyección' : 'Histórico'}
              </span>
              <div className="flex items-center gap-3 font-mono tabular-nums">
                {showWholesale && (
                  <span className={`${theme.textClass} font-semibold`}>
                    {isMayorista ? 'May:' : 'Comp:'} {formatCurrency(activePoint.wholesale)}
                  </span>
                )}
                {showRetail && (
                  <span className="text-slate-900 font-semibold">
                    Cons: {formatCurrency(activePoint.retail)}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="sm:hidden mb-2 text-xs text-slate-400">
              Toca o desliza sobre la gráfica para consultar cada día proyectado
            </div>
          )}

          <div className="relative">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-auto overflow-visible touch-pan-y"
              onMouseLeave={() => setHoverIdx(null)}
              onTouchStart={handleTouchInteraction}
              onTouchMove={handleTouchInteraction}
            >
              {/* Forecast background tint */}
              <rect
                x={xAt(splitIndex)}
                y={padTop}
                width={width - padRight - xAt(splitIndex)}
                height={plotH}
                fill="#f8fafc"
              />

              {/* Horizontal grid */}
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
                      className="fill-slate-500 font-mono text-xs tabular-nums"
                    >
                      ${Math.round(tick).toLocaleString('es-CO')}
                    </text>
                  </g>
                );
              })}

              {/* "Hoy" divider line */}
              <line
                x1={xAt(splitIndex)}
                y1={padTop}
                x2={xAt(splitIndex)}
                y2={padTop + plotH}
                stroke="#94a3b8"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              <text
                x={xAt(splitIndex)}
                y={padTop - 6}
                textAnchor="middle"
                className="fill-slate-600 font-mono text-xs font-semibold"
              >
                Hoy
              </text>

              {/* Confidence band for wholesale projection (Mayorista only) */}
              {isMayorista && showWholesale && confidenceAreaPath && (
                <path d={confidenceAreaPath} fill={theme.primaryChartFillRgba} />
              )}

              {/* Historical OLS trendline (Mayorista only) */}
              {isMayorista && showWholesale && (
                <path
                  d={regressionFitPath}
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth={1.25}
                  strokeDasharray="2 3"
                />
              )}

              {/* Historical & Forecast lines */}
              {showRetail && (
                <>
                  <path
                    d={histRetailPath}
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth={2}
                  />
                  <path
                    d={projRetailPath}
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth={2}
                    strokeDasharray="5 4"
                  />
                </>
              )}

              {showWholesale && (
                <>
                  <path
                    d={histWholesalePath}
                    fill="none"
                    stroke={theme.primaryChartHex}
                    strokeWidth={2.25}
                  />
                  <path
                    d={projWholesalePath}
                    fill="none"
                    stroke={theme.primaryChartHex}
                    strokeWidth={2.25}
                    strokeDasharray="5 4"
                  />
                </>
              )}

              {/* X labels */}
              {[0, 7, splitIndex, combinedPoints.length - 1].map((idx) => (
                <text
                  key={idx}
                  x={xAt(idx)}
                  y={height - 8}
                  textAnchor={
                    idx === 0
                      ? 'start'
                      : idx === combinedPoints.length - 1
                        ? 'end'
                        : 'middle'
                  }
                  className="fill-slate-500 font-mono text-xs"
                >
                  {combinedPoints[idx]?.label}
                </text>
              ))}

              {/* Hover crosshair */}
              {hoverIdx !== null && activePoint && (
                <g>
                  <line
                    x1={xAt(hoverIdx)}
                    y1={padTop}
                    x2={xAt(hoverIdx)}
                    y2={padTop + plotH}
                    stroke="#64748b"
                    strokeWidth={1}
                    strokeDasharray="3 3"
                  />
                  {showRetail && (
                    <circle
                      cx={xAt(hoverIdx)}
                      cy={yAt(activePoint.retail)}
                      r={4}
                      fill="#0f172a"
                      stroke="#ffffff"
                      strokeWidth={2}
                    />
                  )}
                  {showWholesale && (
                    <circle
                      cx={xAt(hoverIdx)}
                      cy={yAt(activePoint.wholesale)}
                      r={4.5}
                      fill={theme.primaryChartHex}
                      stroke="#ffffff"
                      strokeWidth={2}
                    />
                  )}
                </g>
              )}

              {/* Hover columns */}
              {combinedPoints.map((_, idx) => {
                const colW = plotW / Math.max(1, combinedPoints.length - 1);
                const x = idx === 0 ? padLeft : xAt(idx) - colW / 2;
                const w =
                  idx === 0 || idx === combinedPoints.length - 1
                    ? colW / 2
                    : colW;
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

            {hoverIdx !== null && activePoint && (
              <div
                className="hidden sm:block pointer-events-none absolute top-2 z-10 bg-white border border-slate-200 rounded-lg shadow-sm px-3 py-2 text-xs min-w-[215px]"
                style={{
                  left:
                    hoverIdx > combinedPoints.length * 0.62
                      ? 'auto'
                      : `${Math.min(68, (hoverIdx / (combinedPoints.length - 1)) * 82 + 8)}%`,
                  right:
                    hoverIdx > combinedPoints.length * 0.62
                      ? `${Math.max(4, 100 - (hoverIdx / (combinedPoints.length - 1)) * 90)}%`
                      : 'auto',
                }}
              >
                <div className="font-mono text-xs text-slate-500 mb-1 border-b border-slate-100 pb-1 flex items-center justify-between gap-2">
                  <span>{activePoint.label}</span>
                  <span
                    className={
                      activePoint.isForecast
                        ? `${theme.textClass} font-semibold`
                        : 'text-slate-500'
                    }
                  >
                    {activePoint.isForecast ? 'Proyección' : 'Histórico'}
                  </span>
                </div>
                <div className="space-y-1">
                  {showWholesale && (
                    <div className="flex items-center justify-between gap-4">
                      <span className={theme.textClass}>
                        {isMayorista ? 'Mayorista:' : 'Compra:'}
                      </span>
                      <span className={`font-mono font-semibold ${theme.textClass} tabular-nums`}>
                        {formatCurrency(activePoint.wholesale)}
                        {unitSuffix}
                      </span>
                    </div>
                  )}
                  {showRetail && (
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-slate-600">Consumidor:</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(activePoint.retail)}
                        {unitSuffix}
                      </span>
                    </div>
                  )}
                  {activePoint.isForecast &&
                    showWholesale &&
                    activePoint.wholesaleLow !== undefined &&
                    activePoint.wholesaleHigh !== undefined && (
                      <div className="pt-1 border-t border-slate-100 text-xs text-slate-500 font-mono tabular-nums">
                        Rango May.: {formatCurrency(activePoint.wholesaleLow)} –{' '}
                        {formatCurrency(activePoint.wholesaleHigh)}
                      </div>
                    )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 7-day breakdown table */}
        <div className="xl:col-span-4 min-w-0 border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-800">
            {isMayorista
              ? 'Estimación diaria (próximos 7 días)'
              : 'Referencia diaria de compra y venta (7d)'}
          </div>
          <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50/50">
                <th className="py-2 px-3">Día</th>
                <th className="py-2 px-2 text-right">
                  {isMayorista ? 'Mayorista' : 'Compra'}
                </th>
                <th className="py-2 px-2 text-right">
                  {isMayorista ? 'Consumidor' : 'Venta'}
                </th>
                <th className="py-2 px-3 text-right">
                  {isMayorista ? 'Brecha' : 'Margen'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
              {forecast.points.map((fp) => {
                const spread = formatSpreadPct(fp.wholesale, fp.retail);
                return (
                  <tr key={fp.date} className="hover:bg-slate-50/70">
                    <td className="py-2 px-3 text-slate-700 font-sans whitespace-nowrap">
                      <span className="font-mono text-slate-500 mr-1.5">
                        +{fp.dayOffset}d
                      </span>
                      {fp.label}
                    </td>
                    <td className={`py-2 px-2 text-right font-semibold ${theme.textClass}`}>
                      {formatCurrency(fp.wholesale * scale)}
                    </td>
                    <td className="py-2 px-2 text-right font-semibold text-slate-900">
                      {formatCurrency(fp.retail * scale)}
                    </td>
                    <td className="py-2 px-3 text-right text-slate-500">
                      {isMayorista
                        ? `+${spread.toFixed(0)}%`
                        : `+${formatCurrency((fp.retail - fp.wholesale) * scale)}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-500 flex items-center gap-1.5 pt-2 border-t border-slate-100">
        <Info className="w-3.5 h-3.5 shrink-0" />
        {isMayorista
          ? 'Estimación calculada mediante regresión lineal simple por mínimos cuadrados sobre los últimos 30 días de cotización en Colombia; las variaciones climáticas o bloqueos logísticos pueden modificar la trayectoria real.'
          : 'Referencia orientativa basada en el comportamiento de los últimos 30 días; las lluvias o cierres viales pueden cambiar los precios en plaza.'}
      </p>
        </>
      )}
    </section>
  );
}
