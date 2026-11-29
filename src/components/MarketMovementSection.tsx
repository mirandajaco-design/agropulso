import { useMemo } from 'react';
import { Activity, ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import type { AgriculturalProduct, MarketSector } from '../types/market.ts';
import { formatCurrency, formatPct, formatTend, formatTimeAgo } from '../utils/formatters.ts';
import { SECTOR_THEME } from '../utils/sectorTheme.ts';
import {
  MinimizeWindowButton,
  useWindowMinimized,
} from './WindowControls.tsx';

export interface LiveTickMovement {
  id: string;
  productId: string;
  productName: string;
  oldWholesale: number;
  newWholesale: number;
  deltaPct: number;
  timestamp: string;
  timestampIso?: string;
}

interface MarketMovementSectionProps {
  sector?: MarketSector;
  products: AgriculturalProduct[];
  recentMovements: LiveTickMovement[];
  onSelectProduct: (id: string) => void;
  unitScale?: 'kg' | 'libra';
}

export function MarketMovementSection({
  sector = 'mayorista',
  products,
  recentMovements,
  onSelectProduct,
  unitScale = 'kg',
}: MarketMovementSectionProps) {
  const scale = unitScale === 'libra' ? 0.5 : 1;
  const unitLabel = unitScale === 'libra' ? '/lb' : '/kg';
  const isConsumer = sector === 'consumidor';
  const isTendero = sector === 'tendero';
  const theme = SECTOR_THEME[sector];
  const [minimized, toggleMinimized] = useWindowMinimized('market_movement');

  const summary = useMemo(() => {
    let upCount = 0;
    let downCount = 0;
    let flatCount = 0;
    let sumChange = 0;

    for (const p of products) {
      const chg = isConsumer ? p.change24hRetail : p.change24hWholesale;
      sumChange += chg;
      if (chg > 0.15) upCount++;
      else if (chg < -0.15) downCount++;
      else flatCount++;
    }

    const avgChange = products.length > 0 ? sumChange / products.length : 0;

    const topGainers = [...products]
      .sort((a, b) =>
        isConsumer
          ? b.change24hRetail - a.change24hRetail
          : b.change24hWholesale - a.change24hWholesale
      )
      .slice(0, isConsumer ? 5 : 4);

    const topLosers = [...products]
      .sort((a, b) =>
        isConsumer
          ? a.change24hRetail - b.change24hRetail
          : a.change24hWholesale - b.change24hWholesale
      )
      .slice(0, isConsumer ? 5 : 4);

    return { upCount, downCount, flatCount, avgChange, topGainers, topLosers };
  }, [products, isConsumer]);

  return (
    <section className={`bg-white border border-slate-200 rounded-xl p-4 sm:p-5 ${minimized ? '' : 'space-y-4 sm:space-y-5'} ${theme.sectionBorderClass}`}>
      {/* Header + market breadth */}
      <div className={`flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 ${minimized ? '' : 'border-b border-slate-100 pb-4'}`}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className={`text-xs font-medium ${theme.textClass} inline-flex items-center gap-1.5`}>
              <Activity className="w-3.5 h-3.5 shrink-0" />
              {isConsumer
                ? 'Tendencia de la semana · Precio mayorista SIPSA (referencia para tu mercado)'
                : isTendero
                  ? 'Movimientos de la semana · Costo de reposición y precio al público'
                  : 'Tendencia de la semana · Centrales mayoristas de Colombia'}
            </div>
            <h2 className="text-base font-semibold text-slate-900 mt-0.5">
              {isConsumer
                ? 'Alimentos que subieron o bajaron esta semana'
                : isTendero
                  ? 'Cambios de la semana para tu inventario'
                  : 'Movimiento frente a la semana anterior (SIPSA)'}
            </h2>
          </div>
          <div className="lg:hidden shrink-0">
            <MinimizeWindowButton
              minimized={minimized}
              onToggle={toggleMinimized}
              title="Movimiento del mercado"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          <div className="flex items-center gap-1">
            <ArrowUpRight className="w-4 h-4 text-rose-700" />
            <span className="text-slate-500">Alzas:</span>
            <span className="font-mono font-semibold text-rose-700 tabular-nums">
              {summary.upCount}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <ArrowDownRight className="w-4 h-4 text-emerald-700" />
            <span className="text-slate-500">Bajas:</span>
            <span className="font-mono font-semibold text-emerald-700 tabular-nums">
              {summary.downCount}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Minus className="w-4 h-4 text-slate-400" />
            <span className="text-slate-500">Estables:</span>
            <span className="font-mono font-semibold text-slate-700 tabular-nums">
              {summary.flatCount}
            </span>
          </div>
          {!isConsumer && (
            <div className="sm:pl-4 sm:border-l sm:border-slate-200 flex items-center gap-1.5">
              <span className="text-slate-500">Índice canasta:</span>
              <span
                className={`font-mono font-semibold tabular-nums ${
                  summary.avgChange > 0
                    ? 'text-rose-700'
                    : summary.avgChange < 0
                      ? 'text-emerald-700'
                      : 'text-slate-700'
                }`}
              >
                {formatTend(summary.avgChange)}
              </span>
            </div>
          )}
          <div className="hidden lg:block shrink-0">
            <MinimizeWindowButton
              minimized={minimized}
              onToggle={toggleMinimized}
              title="Movimiento del mercado"
            />
          </div>
        </div>
      </div>

      {/* Breakdown columns */}
      {!minimized && (
      <div
        className={`grid grid-cols-1 gap-4 sm:gap-5 ${
          isConsumer ? 'lg:grid-cols-2' : 'lg:grid-cols-3'
        }`}
      >
        {/* Top Losers first for consumers (best savings), or Top Gainers first for B2B */}
        {isConsumer && (
          <div className="min-w-0 border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-900">
                Bajaron de precio esta semana
              </span>
              <span className="text-xs text-emerald-700 font-medium">
                Buen momento para comprar
              </span>
            </div>
            <ul className="divide-y divide-slate-100 text-xs">
              {summary.topLosers.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => onSelectProduct(p.id)}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-slate-50 transition-colors text-left cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-slate-900 truncate">
                        {p.name}
                      </div>
                      <div className="text-xs text-slate-500 font-mono tabular-nums">
                        {formatCurrency(p.retailPrice * scale)}
                        {unitLabel} · {p.category}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-0.5 font-mono font-semibold text-emerald-700 tabular-nums shrink-0">
                      <ArrowDownRight className="w-3.5 h-3.5" />
                      {formatTend(p.change24hRetail)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Top Gainers */}
        <div className="min-w-0 border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-900">
              {isConsumer ? 'Suben esta semana' : 'Suben esta semana'}
            </span>
            <span className="text-xs text-rose-700 font-medium">
              {isConsumer ? 'Menor oferta' : 'Presión alcista'}
            </span>
          </div>
          <ul className="divide-y divide-slate-100 text-xs">
            {summary.topGainers.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onSelectProduct(p.id)}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-slate-50 transition-colors text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-slate-900 truncate">
                      {p.name}
                    </div>
                    <div className="text-xs text-slate-500 font-mono tabular-nums">
                      {isConsumer
                        ? `${formatCurrency(p.retailPrice * scale)}${unitLabel} · ${p.category}`
                        : isTendero
                          ? `Compra: ${formatCurrency(p.wholesalePrice * scale)} · Venta: ${formatCurrency(p.retailPrice * scale)}`
                          : `May: ${formatCurrency(p.wholesalePrice * scale)} · Cons: ${formatCurrency(p.retailPrice * scale)}`}
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-0.5 font-mono font-semibold text-rose-700 tabular-nums shrink-0">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    {formatTend(isConsumer ? p.change24hRetail : p.change24hWholesale)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Top Losers for Mayorista / Tendero */}
        {!isConsumer && (
          <div className="min-w-0 border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-900">
                Bajan esta semana
              </span>
              <span className="text-xs text-emerald-700 font-medium">
                {isTendero ? 'Oportunidad para surtir' : 'Mayor oferta'}
              </span>
            </div>
            <ul className="divide-y divide-slate-100 text-xs">
              {summary.topLosers.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => onSelectProduct(p.id)}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-slate-50 transition-colors text-left cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-slate-900 truncate">
                        {p.name}
                      </div>
                      <div className="text-xs text-slate-500 font-mono tabular-nums">
                        {isTendero
                          ? `Compra: ${formatCurrency(p.wholesalePrice * scale)} · Venta: ${formatCurrency(p.retailPrice * scale)}`
                          : `May: ${formatCurrency(p.wholesalePrice * scale)} · Cons: ${formatCurrency(p.retailPrice * scale)}`}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-0.5 font-mono font-semibold text-emerald-700 tabular-nums shrink-0">
                      <ArrowDownRight className="w-3.5 h-3.5" />
                      {formatTend(p.change24hWholesale)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Live SSE Tick Stream (Mayorista & Tendero only) */}
        {!isConsumer && (
          <div className="min-w-0 border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-900">
                {isTendero
                  ? 'Últimos ajustes de central'
                  : 'Últimos movimientos'}
              </span>
              {!isTendero && (
                <span className="text-xs text-slate-500 font-mono">
                  Pulso SSE
                </span>
              )}
            </div>
            {recentMovements.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                Los precios se actualizan cada semana con el boletín del SIPSA-DANE.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 text-xs max-h-[210px] overflow-y-auto">
                {recentMovements.map((mv) => {
                  const isUp = mv.deltaPct > 0;
                  return (
                    <li key={mv.id}>
                      <button
                        type="button"
                        onClick={() => onSelectProduct(mv.productId)}
                        className="w-full px-3.5 py-2 flex items-center justify-between gap-2 hover:bg-slate-50 transition-colors text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-slate-900 truncate">
                            {mv.productName}
                          </div>
                          <div className="text-xs font-mono text-slate-500 tabular-nums">
                            {formatCurrency(mv.oldWholesale * scale)} →{' '}
                            <span className="text-slate-800 font-medium">
                              {formatCurrency(mv.newWholesale * scale)}
                            </span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div
                            className={`font-mono font-semibold tabular-nums ${
                              isUp ? 'text-rose-700' : 'text-emerald-700'
                            }`}
                          >
                            {formatPct(mv.deltaPct)}
                          </div>
                          <div className="font-mono text-xs text-slate-500 tabular-nums">
                            {mv.timestampIso
                              ? `${formatTimeAgo(mv.timestampIso)} · ${mv.timestamp}`
                              : mv.timestamp}
                          </div>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>
      )}
    </section>
  );
}

