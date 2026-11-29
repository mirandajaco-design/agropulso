import { useEffect, useMemo, useState } from 'react';
import { BellPlus, CalendarRange, Info } from 'lucide-react';
import type { AgriculturalProduct, MarketSector } from '../types/market.ts';
import {
  formatCurrency,
  formatPct,
  formatSpreadPct,
} from '../utils/formatters.ts';
import {
  HistoricalPriceChart,
  getSeriesForTimeframe,
  type ChartTimeframe,
} from './HistoricalPriceChart.tsx';
import { SECTOR_THEME } from '../utils/sectorTheme.ts';
import {
  MinimizeWindowButton,
  useWindowMinimized,
} from './WindowControls.tsx';

interface HistoricalTrendsViewProps {
  sector?: MarketSector;
  products: AgriculturalProduct[];
  selectedProductId: string;
  onSelectProduct: (id: string) => void;
  onInspectProduct: (product: AgriculturalProduct) => void;
  onOpenAlertModal: (product: AgriculturalProduct) => void;
}

const TIMEFRAMES: Array<{ value: ChartTimeframe; label: string }> = [
  { value: '3M', label: '3 meses' },
  { value: '6M', label: '6 meses' },
  { value: '1A', label: '1 año' },
  { value: '3A', label: 'Todo el histórico' },
];

export function HistoricalTrendsView({
  sector = 'mayorista',
  products,
  selectedProductId,
  onSelectProduct,
  onInspectProduct,
  onOpenAlertModal,
}: HistoricalTrendsViewProps) {
  const isConsumer = sector === 'consumidor';
  const isTendero = sector === 'tendero';
  const theme = SECTOR_THEME[sector];

  const [timeframe, setTimeframe] = useState<ChartTimeframe>('1A');
  const [compareId, setCompareId] = useState<string>('');
  const [showSeasonalAvg, setShowSeasonalAvg] = useState(sector === 'mayorista');
  const [unitScale, setUnitScale] = useState<'kg' | 'libra'>(
    sector === 'mayorista' ? 'kg' : 'libra'
  );
  const [chartMin, toggleChartMin] = useWindowMinimized('trends_chart');
  const [tableMin, toggleTableMin] = useWindowMinimized('trends_table');

  useEffect(() => {
    setUnitScale(sector === 'mayorista' ? 'kg' : 'libra');
    if (sector !== 'mayorista') {
      setShowSeasonalAvg(false);
    } else {
      setShowSeasonalAvg(true);
    }
  }, [sector]);

  const scale = unitScale === 'libra' ? 0.5 : 1;
  const unitSuffix = unitScale === 'libra' ? '/lb' : '/kg';

  const product = useMemo(
    () => products.find((p) => p.id === selectedProductId) ?? products[0],
    [products, selectedProductId]
  );

  const compareProduct = useMemo(
    () =>
      compareId && compareId !== product?.id
        ? products.find((p) => p.id === compareId) ?? null
        : null,
    [products, compareId, product?.id]
  );

  const stats = useMemo(() => {
    if (!product) return null;
    const pts = getSeriesForTimeframe(product, timeframe);
    const wholesaleVals = pts.map((p) => p.wholesale);
    const retailVals = pts.map((p) => p.retail);

    const minW = Math.min(...wholesaleVals);
    const maxW = Math.max(...wholesaleVals);
    const minR = Math.min(...retailVals);
    const maxR = Math.max(...retailVals);
    const avgW =
      wholesaleVals.reduce((a, b) => a + b, 0) / wholesaleVals.length;
    const avgR = retailVals.reduce((a, b) => a + b, 0) / retailVals.length;
    const firstW = wholesaleVals[0];
    const lastW = wholesaleVals[wholesaleVals.length - 1];
    const firstR = retailVals[0];
    const lastR = retailVals[retailVals.length - 1];

    const periodChangeW = ((lastW - firstW) / firstW) * 100;
    const periodChangeR = ((lastR - firstR) / firstR) * 100;
    const avgSpreadPct = formatSpreadPct(avgW, avgR);

    return {
      pts,
      minW,
      maxW,
      minR,
      maxR,
      avgW,
      avgR,
      periodChangeW,
      periodChangeR,
      avgSpreadPct,
    };
  }, [product, timeframe]);

  if (!product || !stats) return null;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Control bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col xl:flex-row xl:items-end justify-between gap-3.5 sm:gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full xl:w-auto min-w-0">
          <div className="min-w-0">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
              Producto principal
            </label>
            <select
              value={product.id}
              onChange={(e) => onSelectProduct(e.target.value)}
              className={`w-full min-w-0 max-w-full min-h-[44px] px-3 py-2 text-sm font-semibold bg-white border-2 border-slate-400 shadow-sm rounded-lg text-slate-900 cursor-pointer hover:border-slate-600 ${theme.ringFocusClass}`}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.category})
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
              Comparar contra otro producto
            </label>
            <select
              value={compareId}
              onChange={(e) => setCompareId(e.target.value)}
              className={`w-full min-w-0 max-w-full min-h-[44px] px-3 py-2 text-sm font-semibold bg-white border-2 border-slate-400 shadow-sm rounded-lg text-slate-900 cursor-pointer hover:border-slate-600 ${theme.ringFocusClass}`}
            >
              <option value="">Sin comparación cruzada</option>
              {products
                .filter((p) => p.id !== product.id)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="grid grid-cols-2 sm:flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setUnitScale('libra')}
              className={`px-2.5 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                unitScale === 'libra'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Por libra (500 g)
            </button>
            <button
              type="button"
              onClick={() => setUnitScale('kg')}
              className={`px-2.5 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                unitScale === 'kg'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Por kg
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg max-w-full min-w-0 overflow-x-auto no-scrollbar">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf.value}
                type="button"
                onClick={() => setTimeframe(tf.value)}
                className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  timeframe === tf.value
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>

          {!compareProduct && sector === 'mayorista' && (
            <button
              type="button"
              onClick={() => setShowSeasonalAvg(!showSeasonalAvg)}
              className={`px-3 py-1.5 min-h-[38px] text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showSeasonalAvg
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              {showSeasonalAvg ? 'Ocultar prom. estacional' : 'Ver prom. estacional'}
            </button>
          )}
        </div>
      </section>

      {/* Main Chart Card */}
      <section className={`bg-white border border-slate-200 rounded-xl p-4 sm:p-6 ${chartMin ? '' : 'space-y-5'} ${theme.sectionBorderClass}`}>
        <div className={`flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4 ${chartMin ? '' : 'border-b border-slate-100 pb-4'}`}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className={`text-xs font-medium ${theme.textClass} flex items-center gap-1.5`}>
                <CalendarRange className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {isConsumer
                    ? `Evolución de precio para el hogar · ${product.variety}`
                    : isTendero
                      ? `Costo de surtido vs venta al público · ${product.variety}`
                      : `Serie histórica mayorista vs consumidor · ${product.variety}`}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-semibold text-slate-900 mt-0.5">
                {product.name}
                {compareProduct ? ` vs ${compareProduct.name}` : ''}
              </h2>
            </div>
            <div className="sm:hidden shrink-0">
              <MinimizeWindowButton
                minimized={chartMin}
                onToggle={toggleChartMin}
                title="Gráfico histórico"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto sm:shrink-0">
            {!chartMin && (
              <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => onInspectProduct(product)}
                  className="px-3 py-2 min-h-[38px] text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Ver ficha
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAlertModal(product)}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${theme.primaryBtnClass}`}
                >
                  <BellPlus className="w-3.5 h-3.5" />
                  Nueva alerta
                </button>
              </div>
            )}
            <div className="hidden sm:block">
              <MinimizeWindowButton
                minimized={chartMin}
                onToggle={toggleChartMin}
                title="Gráfico histórico"
              />
            </div>
          </div>
        </div>

        {!chartMin && (
          <>

        <HistoricalPriceChart
          sector={sector}
          product={product}
          compareProduct={compareProduct}
          timeframe={timeframe}
          height={340}
          showSeasonalAvg={sector === 'mayorista' ? showSeasonalAvg : false}
          channelFilter={isConsumer ? 'retail' : 'all'}
          unitScale={unitScale}
        />
        <p className="ap-nota-serie">
          {product.historyNota
            ? `Precio mayorista: ${product.historyNota}. Precio al consumidor: estimación.`
            : product.realHistory
            ? `Precio mayorista: serie mensual del DANE – SIPSA (${({ bogota: 'Bogotá', medellin: 'Medellín', cali: 'Cali', barranquilla: 'Barranquilla', bucaramanga: 'Bucaramanga', pereira: 'Pereira' } as Record<string, string>)[product.historyCity ?? 'bogota'] ?? 'Bogotá'}), enero 2025 – noviembre 2026. Noviembre 2025 no está publicado. Precio al consumidor y vista de 1 mes: estimación.`
            : 'Este producto no tiene serie oficial en los boletines mensuales del SIPSA: la curva es una estimación ilustrativa.'}
        </p>

        {/* Period statistics */}
        {isConsumer ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-100">
            <div>
              <div className="text-xs text-slate-500">Precio más bajo</div>
              <div className="font-mono text-base font-semibold text-emerald-700 tabular-nums mt-0.5">
                {formatCurrency(stats.minR * scale)}
                {unitSuffix}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Precio más alto</div>
              <div className="font-mono text-base font-semibold text-slate-900 tabular-nums mt-0.5">
                {formatCurrency(stats.maxR * scale)}
                {unitSuffix}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Promedio en el periodo</div>
              <div className={`font-mono text-base font-semibold ${theme.textClass} tabular-nums mt-0.5`}>
                {formatCurrency(stats.avgR * scale)}
                {unitSuffix}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Cambio del periodo</div>
              <div
                className={`font-mono text-base font-semibold tabular-nums mt-0.5 ${
                  stats.periodChangeR > 0 ? 'text-rose-700' : 'text-emerald-700'
                }`}
              >
                {formatPct(stats.periodChangeR)}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pt-4 border-t border-slate-100">
            <div>
              <div className="text-xs text-slate-500">
                {isTendero ? 'Mínimo surtido' : 'Mínimo mayorista'}
              </div>
              <div className="font-mono text-base font-semibold text-slate-900 tabular-nums mt-0.5">
                {formatCurrency(stats.minW * scale)}
                {unitSuffix}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">
                {isTendero ? 'Máximo surtido' : 'Máximo mayorista'}
              </div>
              <div className="font-mono text-base font-semibold text-slate-900 tabular-nums mt-0.5">
                {formatCurrency(stats.maxW * scale)}
                {unitSuffix}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">
                {isTendero ? 'Prom. compra plaza' : 'Promedio mayorista'}
              </div>
              <div className={`font-mono text-base font-semibold ${theme.textClass} tabular-nums mt-0.5`}>
                {formatCurrency(stats.avgW * scale)}
                {unitSuffix}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">
                {isTendero ? 'Prom. venta público' : 'Promedio consumidor'}
              </div>
              <div className="font-mono text-base font-semibold text-slate-900 tabular-nums mt-0.5">
                {formatCurrency(stats.avgR * scale)}
                {unitSuffix}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">
                {isTendero ? 'Margen bruto prom.' : 'Brecha histórica prom.'}
              </div>
              <div className="font-mono text-base font-semibold text-slate-900 tabular-nums mt-0.5">
                +{stats.avgSpreadPct.toFixed(1)}%
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">
                {isTendero ? 'Cambio surtido' : 'Cambio del periodo (May.)'}
              </div>
              <div
                className={`font-mono text-base font-semibold tabular-nums mt-0.5 ${
                  stats.periodChangeW > 0 ? 'text-rose-700' : 'text-emerald-700'
                }`}
              >
                {formatPct(stats.periodChangeW)}
              </div>
            </div>
          </div>
        )}
          </>
        )}
      </section>

      {/* Historical Breakdown Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className={`px-5 py-3.5 ${tableMin ? '' : 'border-b border-slate-200'} flex flex-wrap items-center justify-between gap-2`}>
          <h3 className="text-sm font-semibold text-slate-900">
            {isConsumer
              ? 'Historial de precios para el hogar'
              : isTendero
                ? 'Historial de compra en plaza vs venta al público'
                : 'Registro histórico de brecha mayorista vs consumidor final'}
          </h3>
          <div className="flex items-center gap-3">
            {!isConsumer && !tableMin && (
              <span className="text-xs text-slate-500 hidden sm:inline-flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5" />
                Los ajustes en central mayorista suelen reflejarse en anaquel entre 48 y 96 horas después
              </span>
            )}
            <MinimizeWindowButton
              minimized={tableMin}
              onToggle={toggleTableMin}
              title="Tabla histórica"
            />
          </div>
        </div>

        {!tableMin && (
        <div className="overflow-x-auto max-h-80">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
              <tr>
                <th className="py-2.5 px-5">Fecha / Periodo</th>
                {!isConsumer && (
                  <th className="py-2.5 px-4 text-right">
                    {isTendero ? 'Compra en plaza' : 'Precio Mayorista'}
                  </th>
                )}
                <th className="py-2.5 px-4 text-right">
                  {isConsumer
                    ? `Precio hogar (${unitScale === 'libra' ? '$/lb' : '$/kg'})`
                    : isTendero
                      ? 'Venta al público'
                      : 'Consumidor Final'}
                </th>
                {sector === 'mayorista' && (
                  <th className="py-2.5 px-4 text-right">Promedio Estacional</th>
                )}
                {!isConsumer && (
                  <>
                    <th className="py-2.5 px-4 text-right">
                      {isTendero
                        ? `Ganancia bruta (${unitScale === 'libra' ? '$/lb' : '$/kg'})`
                        : `Diferencial (${unitScale === 'libra' ? '$/lb' : '$/kg'})`}
                    </th>
                    <th className="py-2.5 px-5 text-right">Margen (%)</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {[...stats.pts].reverse().map((pt) => {
                const spreadAbs = (pt.retail - pt.wholesale) * scale;
                const spreadPct = formatSpreadPct(pt.wholesale, pt.retail);
                return (
                  <tr key={pt.date} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-5 font-mono text-slate-700">
                      {pt.label} · {pt.date}
                    </td>
                    {!isConsumer && (
                      <td className={`py-2.5 px-4 text-right font-mono font-semibold ${theme.textClass} tabular-nums`}>
                        {formatCurrency(pt.wholesale * scale)}
                      </td>
                    )}
                    <td className={`py-2.5 px-4 text-right font-mono font-semibold ${isConsumer ? theme.textClass : 'text-slate-900'} tabular-nums`}>
                      {formatCurrency(pt.retail * scale)}
                    </td>
                    {sector === 'mayorista' && (
                      <td className="py-2.5 px-4 text-right font-mono text-amber-700 tabular-nums">
                        {formatCurrency(pt.seasonalAvgWholesale * scale)}
                      </td>
                    )}
                    {!isConsumer && (
                      <>
                        <td className="py-2.5 px-4 text-right font-mono text-slate-600 tabular-nums">
                          +{formatCurrency(spreadAbs)}
                        </td>
                        <td className="py-2.5 px-5 text-right font-mono text-slate-700 tabular-nums">
                          +{spreadPct.toFixed(1)}%
                        </td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        )}
      </section>
    </div>
  );
}
