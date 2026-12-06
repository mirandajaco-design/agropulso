import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  BellPlus,
  ChevronRight,
  GitCompareArrows,
  Search,
  ShoppingBasket,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type {
  AgriculturalProduct,
  ConsumerListItem,
  MarketSector,
  ProductCategory,
  SeasonStatus,
} from '../types/market.ts';
import {
  SEASON_STATUS_META,
  computeIndividualPrice,
  formatCurrency,
  formatPct,
  formatTend,
  formatSpreadPct,
  formatTimeAgo,
  pricePerPound,
  etiquetaFuente,
  lineaCorabastos, lineaSipsaDiario, lineaTiendas, lineaTiendasMayor,
} from '../utils/formatters.ts';
import { SECTOR_THEME } from '../utils/sectorTheme.ts';
import {
  HistoricalPriceChart,
  PriceSparkline,
  type ChartTimeframe,
} from './HistoricalPriceChart.tsx';
import { ProduceVisual } from './ProduceVisual.tsx';
import {
  MarketMovementSection,
  type LiveTickMovement,
} from './MarketMovementSection.tsx';
import {
  MinimizeWindowButton,
  triggerBulkWindowMinimize,
  useWindowMinimized,
} from './WindowControls.tsx';

interface PriceDashboardViewProps {
  sector: MarketSector;
  products: AgriculturalProduct[];
  selectedProductId: string;
  onSelectProduct: (id: string) => void;
  onInspectProduct: (product: AgriculturalProduct) => void;
  onOpenAlertModal: (product: AgriculturalProduct) => void;
  activeAlertsCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  recentMovements: LiveTickMovement[];
  marketList: ConsumerListItem[];
  onToggleListItem: (productId: string) => void;
  onOpenMarketList: () => void;
}

const CATEGORIES: Array<'Todos' | ProductCategory> = [
  'Todos',
  'Frutas',
  'Hortalizas',
  'Tubérculos y Raíces',
  'Granos y Legumbres',
  'Huevos y Lácteos',
  'Carnes y Pollo',
  'Pescados',
  'Procesados',
];

const SEASON_FILTERS: Array<{ value: 'all' | SeasonStatus; label: string }> = [
  { value: 'all', label: 'Todas las temporadas' },
  { value: 'en_cosecha', label: 'Precio bajo' },
  { value: 'proxima_cosecha', label: 'Baja pronto' },
  { value: 'temporada_baja', label: 'Precio alto' },
  { value: 'todo_el_ano', label: 'Estable o sin dato' },
];

export function PriceDashboardView({
  sector,
  products,
  selectedProductId,
  onSelectProduct,
  onInspectProduct,
  onOpenAlertModal,
  activeAlertsCount,
  searchQuery,
  onSearchChange,
  recentMovements,
  marketList,
  onToggleListItem,
  onOpenMarketList,
}: PriceDashboardViewProps) {
  const isConsumer = sector === 'consumidor';
  const isTendero = sector === 'tendero';
  const isMayorista = sector === 'mayorista';
  const theme = SECTOR_THEME[sector];

  const selectedListProductIds = useMemo(
    () => new Set(marketList.filter((i) => i.selected).map((i) => i.productId)),
    [marketList]
  );

  const [categoryFilter, setCategoryFilter] = useState<'Todos' | ProductCategory>('Todos');
  const [seasonFilter, setSeasonFilter] = useState<'all' | SeasonStatus>('all');
  const [unitMode, setUnitMode] = useState<'kg' | 'libra' | 'empaque'>(() =>
    sector === 'mayorista' ? 'kg' : 'libra'
  );
  const [chartTimeframe, setChartTimeframe] = useState<ChartTimeframe>('1A');
  const effectiveUnitMode: 'kg' | 'libra' | 'empaque' =
    isConsumer && unitMode === 'empaque' ? 'libra' : unitMode;
  const unitScale: 'kg' | 'libra' = effectiveUnitMode === 'libra' ? 'libra' : 'kg';
  const [compareProductId, setCompareProductId] = useState<string | null>(null);
  const [chartChannelFilter, setChartChannelFilter] = useState<'all' | 'wholesale' | 'retail'>(
    sector === 'consumidor' ? 'retail' : 'all'
  );
  const [sortBy, setSortBy] = useState<'name' | 'wholesale' | 'retail' | 'spread' | 'change'>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [kpisMin, toggleKpisMin] = useWindowMinimized('dashboard_kpis');
  const [filtersMin, toggleFiltersMin] = useWindowMinimized('dashboard_filters');
  const [tableMin, toggleTableMin] = useWindowMinimized('dashboard_table');
  const [inspectorMin, toggleInspectorMin] = useWindowMinimized('dashboard_inspector');
  const [, setRelativeClockTick] = useState(0);

  const allDashboardWindowsMin = kpisMin && filtersMin && tableMin && inspectorMin;
  const dashboardWindowIds = [
    'dashboard_kpis',
    'dashboard_filters',
    'dashboard_table',
    'dashboard_inspector',
    'prediction_7d',
    'market_movement',
  ];

  useEffect(() => {
    const id = window.setInterval(() => {
      setRelativeClockTick((t) => t + 1);
    }, 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (sector === 'consumidor') {
      setUnitMode('libra');
      setChartChannelFilter('retail');
      if (sortBy === 'wholesale' || sortBy === 'spread') {
        setSortBy('name');
      }
    } else if (sector === 'tendero') {
      setUnitMode('libra');
      setChartChannelFilter('all');
    } else {
      setUnitMode('kg');
      setChartChannelFilter('all');
    }
  }, [sector]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (categoryFilter !== 'Todos' && p.category !== categoryFilter) return false;
      if (seasonFilter !== 'all' && p.seasonStatus !== seasonFilter) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.variety.toLowerCase().includes(q) &&
        !p.characteristics.originRegions.some((r) => r.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      let diff = 0;
      if (sortBy === 'name') diff = a.name.localeCompare(b.name);
      else if (sortBy === 'wholesale') diff = a.wholesalePrice - b.wholesalePrice;
      else if (sortBy === 'retail') diff = a.retailPrice - b.retailPrice;
      else if (sortBy === 'spread') {
        diff =
          formatSpreadPct(a.wholesalePrice, a.retailPrice) -
          formatSpreadPct(b.wholesalePrice, b.retailPrice);
      } else if (sortBy === 'change') {
        diff = isConsumer
          ? a.change24hRetail - b.change24hRetail
          : a.change24hWholesale - b.change24hWholesale;
      }
      return sortAsc ? diff : -diff;
    });
  }, [products, categoryFilter, seasonFilter, searchQuery, sortBy, sortAsc, isConsumer]);

  const selectedProduct = useMemo(
    () =>
      products.find((p) => p.id === selectedProductId) ??
      filteredProducts[0] ??
      products[0],
    [products, filteredProducts, selectedProductId]
  );

  const compareProduct = useMemo(
    () =>
      compareProductId && compareProductId !== selectedProduct?.id
        ? products.find((p) => p.id === compareProductId) ?? null
        : null,
    [products, compareProductId, selectedProduct?.id]
  );

  const handleToggleCompare = (id: string) => {
    if (id === selectedProduct?.id) {
      if (compareProduct) {
        onSelectProduct(compareProduct.id);
        setCompareProductId(null);
      }
      return;
    }
    setCompareProductId((prev) => (prev === id ? null : id));
  };

  // KPI summary metrics
  const kpis = useMemo(() => {
    const inHarvest = products.filter((p) => p.seasonStatus === 'en_cosecha').length;
    const upcoming = products.filter((p) => p.seasonStatus === 'proxima_cosecha').length;
    const avgSpread =
      products.reduce(
        (acc, p) => acc + formatSpreadPct(p.wholesalePrice, p.retailPrice),
        0
      ) / Math.max(1, products.length);
    const avgRetailKg =
      products.reduce((acc, p) => acc + p.retailPrice, 0) /
      Math.max(1, products.length);
    const biggestDrop = [...products].sort(
      (a, b) => a.change24hWholesale - b.change24hWholesale
    )[0];
    const biggestRetailDrop = [...products].sort(
      (a, b) => a.change24hRetail - b.change24hRetail
    )[0];

    return {
      inHarvest,
      upcoming,
      avgSpread,
      avgRetailKg,
      biggestDrop,
      biggestRetailDrop,
    };
  }, [products]);

  const handleSort = (key: typeof sortBy) => {
    if (sortBy === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortBy(key);
      setSortAsc(key === 'name');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 4-column summary KPI strip (2x2 on mobile) */}
      <section className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
            Indicadores clave
            {kpisMin
              ? ` · ${kpis.inHarvest}/${products.length} a precio bajo · ${activeAlertsCount} alertas`
              : ''}
          </span>
          <div className="flex items-center gap-2">
            {isConsumer && (
              <button
                type="button"
                onClick={onOpenMarketList}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[28px] text-xs font-medium rounded-md border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                <ShoppingBasket className="w-3.5 h-3.5" />
                Lista de Mercado ({selectedListProductIds.size})
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                triggerBulkWindowMinimize(!allDashboardWindowsMin, dashboardWindowIds)
              }
              className="ap-plegar-todo"
            >
              {allDashboardWindowsMin ? 'Abrir todo' : 'Plegar todo'}
            </button>
            <MinimizeWindowButton
              minimized={kpisMin}
              onToggle={toggleKpisMin}
              title="Indicadores clave"
            />
          </div>
        </div>
        {!kpisMin && (
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <div className={`bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 ${theme.sectionBorderClass}`}>
          <div className="text-xs sm:text-xs text-slate-500 truncate">
            {'Precio bajo de temporada'}
          </div>
          <div className="mt-1 sm:mt-1.5 flex items-baseline justify-between gap-1">
            <span className="font-mono text-lg sm:text-2xl font-semibold text-slate-900 tabular-nums">
              {kpis.inHarvest}
              <span className="text-xs sm:text-sm font-normal text-slate-500">
                /{products.length}
              </span>
            </span>
            <span className={`text-xs sm:text-xs font-medium ${theme.textClass} whitespace-nowrap`}>
              +{kpis.upcoming} próx.
            </span>
          </div>
          <div className="text-xs sm:text-xs text-slate-500 mt-1 line-clamp-1">
            {'Según precios mensuales SIPSA'}
          </div>
        </div>

        {isConsumer ? (
          <div className={`bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 ${theme.sectionBorderClass}`}>
            <div className="text-xs sm:text-xs text-slate-500 truncate">
              Promedio por libra (500 g)
            </div>
            <div className="mt-1 sm:mt-1.5 flex items-baseline justify-between gap-1">
              <span className={`font-mono text-lg sm:text-2xl font-semibold ${theme.textClass} tabular-nums`}>
                {formatCurrency(pricePerPound(kpis.avgRetailKg))}
              </span>
              <span className="text-xs sm:text-xs text-slate-600 hidden sm:inline">
                Canasta hogar
              </span>
            </div>
            <div className="text-xs sm:text-xs text-slate-500 mt-1 line-clamp-1">
              Referencia en tiendas y fruvers
            </div>
          </div>
        ) : (
          <div className={`bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 ${theme.sectionBorderClass}`}>
            <div className="text-xs sm:text-xs text-slate-500 truncate">
              {isTendero ? 'Margen bruto promedio' : 'Brecha may. vs cons.'}
            </div>
            <div className="mt-1 sm:mt-1.5 flex items-baseline justify-between gap-1">
              <span className={`font-mono text-lg sm:text-2xl font-semibold ${theme.textClass} tabular-nums`}>
                +{kpis.avgSpread.toFixed(1)}%
              </span>
              <span className="text-xs sm:text-xs text-slate-600 hidden sm:inline">
                {isTendero ? 'Sobre compra' : 'Margen prom.'}
              </span>
            </div>
            <div className="text-xs sm:text-xs text-slate-500 mt-1 line-clamp-1">
              {isTendero ? 'Compra en plaza vs venta (estimado)' : 'Central vs punto final (estimado)'}
            </div>
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4">
          <div className="text-xs sm:text-xs text-slate-500 truncate">
            {isConsumer
              ? 'Baja esta semana'
              : isTendero
                ? 'Oportunidad de surtido (semana)'
                : 'Mayor baja (semana)'}
          </div>
          <div className="mt-1 sm:mt-1.5 flex items-baseline justify-between gap-1.5">
            <span className="font-display text-sm sm:text-lg font-semibold text-slate-900 truncate">
              {isConsumer
                ? kpis.biggestRetailDrop?.name
                : kpis.biggestDrop?.name}
            </span>
            <span className="font-mono text-xs sm:text-sm font-semibold text-emerald-700 tabular-nums shrink-0">
              {isConsumer
                ? kpis.biggestRetailDrop
                  ? formatTend(kpis.biggestRetailDrop.change24hRetail)
                  : '0%'
                : kpis.biggestDrop
                  ? formatTend(kpis.biggestDrop.change24hWholesale)
                  : '0%'}
            </span>
          </div>
          <div className="text-xs sm:text-xs text-slate-500 mt-1 font-mono tabular-nums truncate">
            {isConsumer
              ? `Hoy: ${
                  kpis.biggestRetailDrop
                    ? formatCurrency(pricePerPound(kpis.biggestRetailDrop.retailPrice))
                    : '$0'
                }/lb`
              : `May: ${
                  kpis.biggestDrop
                    ? formatCurrency(kpis.biggestDrop.wholesalePrice)
                    : '$0'
                }/kg`}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4">
          <div className="text-xs sm:text-xs text-slate-500 truncate">
            {isConsumer ? 'Tus alertas activas' : 'Alertas sin atender'}
          </div>
          <div className="mt-1 sm:mt-1.5 flex items-baseline justify-between gap-1">
            <span className="font-mono text-lg sm:text-2xl font-semibold text-slate-900 tabular-nums">
              {activeAlertsCount}
            </span>
            <span
              className={`text-xs sm:text-xs font-medium whitespace-nowrap ${
                activeAlertsCount > 0 ? 'text-amber-700' : 'text-emerald-700'
              }`}
            >
              {activeAlertsCount > 0 ? 'Revisar' : 'Estable'}
            </span>
          </div>
          <div className="text-xs sm:text-xs text-slate-500 mt-1 line-clamp-1">
            {isConsumer ? 'Avisos de precio bajo' : 'Monitoreo continuo'}
          </div>
        </div>
      </div>
        )}
      </section>

      {/* Toolbar: Category + Season + Unit Switch */}
      <section className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 truncate">
            <SlidersHorizontal className={`w-3.5 h-3.5 shrink-0 ${theme.textClass}`} />
            Filtros y búsqueda
            {filtersMin && (
              <span className="font-normal text-slate-500 truncate">
                · {categoryFilter} · {effectiveUnitMode === 'libra' ? 'Libra' : effectiveUnitMode === 'kg' ? 'Kg' : 'Empaque'}
                {searchQuery ? ` · «${searchQuery}»` : ''}
              </span>
            )}
          </span>
          <MinimizeWindowButton
            minimized={filtersMin}
            onToggle={toggleFiltersMin}
            title="Filtros y búsqueda"
          />
        </div>
        {!filtersMin && (
          <>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3">
          {/* Category segmented tabs (horizontal scroll on mobile) */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto no-scrollbar sm:flex-wrap">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Unit switch */}
          <div
            className={`grid ${
              isConsumer ? 'grid-cols-2' : 'grid-cols-3'
            } sm:inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0`}
          >
            {!isConsumer && (
              <button
                type="button"
                onClick={() => setUnitMode('kg')}
                className={`px-2.5 sm:px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  effectiveUnitMode === 'kg'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Por kg
              </button>
            )}
            <button
              type="button"
              onClick={() => setUnitMode('libra')}
              className={`px-2 sm:px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                effectiveUnitMode === 'libra'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span className="sm:hidden">Libra (500g)</span>
              <span className="hidden sm:inline">Por libra (500 g)</span>
            </button>
            {isConsumer ? (
              <button
                type="button"
                onClick={() => setUnitMode('kg')}
                className={`px-2.5 sm:px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  effectiveUnitMode === 'kg'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Por kg
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setUnitMode('empaque')}
                className={`px-2 sm:px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  effectiveUnitMode === 'empaque'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span className="sm:hidden">Empaque</span>
                <span className="hidden sm:inline">
                  {isTendero ? 'Costo empaque' : 'Empaque mayorista'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Second row: Season filter + search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 pt-2.5 border-t border-slate-100">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap pb-0.5 sm:pb-0">
            <span className="text-xs text-slate-500 inline-flex items-center gap-1 mr-1 shrink-0">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Temporada:
            </span>
            {SEASON_FILTERS.map((sf) => (
              <button
                key={sf.value}
                type="button"
                onClick={() => setSeasonFilter(sf.value)}
                className={`px-2.5 py-1.5 min-h-[34px] text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  seasonFilter === sf.value
                    ? theme.activeButtonClass
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {sf.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64 shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar producto u origen..."
              className={`w-full min-h-[40px] pl-8 pr-8 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 ${theme.ringFocusClass}`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Limpiar búsqueda"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
          </>
        )}
      </section>

      {/* Main Split: Price Comparison Table + Live Historical Chart Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Price Table (7 cols on xl) */}
        <section className={`xl:col-span-7 min-w-0 bg-white border border-slate-200 rounded-xl overflow-hidden ${theme.sectionBorderClass}`}>
          <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full shrink-0 ${theme.dotClass}`} aria-hidden="true" />
                {isConsumer
                  ? 'Precios de referencia para tu mercado en casa'
                  : isTendero
                    ? 'Pizarra de surtido y margen para tiendas y fruvers'
                    : 'Pizarra comparativa: Mayorista vs Consumidor Final'}
              </h2>
              <p className="text-xs text-slate-500">
                {isConsumer
                  ? 'Toca cualquier alimento para ver su evolución o comparar dos productos'
                  : 'Haz clic en una fila para ver su gráfico o pulsa «Comparar» para graficar dos productos juntos'}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {compareProduct && (
                <button
                  type="button"
                  onClick={() => setCompareProductId(null)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  Comparando 2
                  <X className="w-3 h-3" />
                </button>
              )}
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {filteredProducts.length} productos
              </span>
              <MinimizeWindowButton
                minimized={tableMin}
                onToggle={toggleTableMin}
                title="Pizarra de precios"
              />
            </div>
          </div>

          {!tableMin && (filteredProducts.length === 0 ? (
            <div className="p-8 sm:p-10 text-center">
              <p className="text-sm font-medium text-slate-800">
                No hay productos que coincidan con los filtros seleccionados
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Prueba restableciendo la categoría, estado de cosecha o búsqueda.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('Todos');
                  setSeasonFilter('all');
                  onSearchChange('');
                }}
                className="mt-4 px-4 py-2.5 min-h-[44px] text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                Restablecer filtros
              </button>
            </div>
          ) : (
            <>
              {/* Mobile Touch Card List */}
              <div className="md:hidden divide-y divide-slate-100 max-h-[460px] overflow-y-auto">
                {filteredProducts.map((p) => {
                  const isPrimary = selectedProduct?.id === p.id;
                  const isSecondary = compareProduct?.id === p.id;
                  const seasonMeta = SEASON_STATUS_META[p.seasonStatus];
                  const spreadPct = formatSpreadPct(
                    p.wholesalePrice,
                    p.retailPrice
                  );
                  const wholesaleDisplay =
                    effectiveUnitMode === 'kg'
                      ? p.wholesalePrice
                      : effectiveUnitMode === 'libra'
                        ? pricePerPound(p.wholesalePrice)
                        : p.wholesalePrice * p.wholesalePackKg;
                  const prevWholesaleDisplay =
                    effectiveUnitMode === 'kg'
                      ? p.previousWholesalePrice
                      : effectiveUnitMode === 'libra'
                        ? pricePerPound(p.previousWholesalePrice)
                        : p.previousWholesalePrice * p.wholesalePackKg;
                  const retailDisplay =
                    effectiveUnitMode === 'libra'
                      ? pricePerPound(p.retailPrice)
                      : p.retailPrice;
                  const prevRetailDisplay =
                    effectiveUnitMode === 'libra'
                      ? pricePerPound(p.previousRetailPrice)
                      : p.previousRetailPrice;
                  const timeAgoLabel = formatTimeAgo(p.lastUpdated);
                  const marginDisplay =
                    effectiveUnitMode === 'libra'
                      ? pricePerPound(p.retailPrice) - pricePerPound(p.wholesalePrice)
                      : p.retailPrice - p.wholesalePrice;
                  const individualRetailPrice = computeIndividualPrice(
                    p.retailPrice,
                    p.individualUnit
                  );
                  const activeChange = isConsumer
                    ? p.change24hRetail
                    : p.change24hWholesale;
                  const isUp = activeChange > 0;
                  const isDown = activeChange < 0;
                  const deltaDirection =
                    p.wholesalePrice > p.previousWholesalePrice
                      ? 'animate-flash-up'
                      : p.wholesalePrice < p.previousWholesalePrice
                        ? 'animate-flash-down'
                        : '';

                  return (
                    <div
                      key={p.id}
                      onClick={() => {
                        if (p.id === compareProductId) {
                          setCompareProductId(selectedProduct?.id ?? null);
                        }
                        onSelectProduct(p.id);
                      }}
                      className={`p-3.5 space-y-2.5 transition-colors cursor-pointer ${deltaDirection} ${
                        isPrimary
                          ? theme.rowSelectedClass
                          : isSecondary
                            ? 'bg-indigo-50/55'
                            : 'active:bg-slate-50'
                      }`}
                    >
                      {/* Top row: Image + Title + 24h Change */}
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ProduceVisual product={p} size="sm" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-semibold text-slate-900 truncate">
                                {p.name}{!p.verified && <span className="ap-sindato">sin dato oficial</span>}
                              </span>
                              {isPrimary && (
                                <span className={`font-mono text-xs font-semibold ${theme.textClass} shrink-0`}>
                                  [1]
                                </span>
                              )}
                              {isSecondary && (
                                <span className="font-mono text-xs font-semibold text-indigo-700 shrink-0">
                                  [2]
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500 truncate">
                              <span className={`font-medium ${seasonMeta.textClass}`}>
                                {p.sinCalendario ? 'Sin dato' : seasonMeta.shortLabel}
                              </span>
                              <span className="mx-1 text-slate-300">·</span>
                              <span>
                                {isConsumer ? p.category : p.wholesaleMinUnit}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span
                            className={`inline-flex items-center gap-0.5 font-mono text-xs font-semibold tabular-nums ${
                              isUp
                                ? 'text-rose-700'
                                : isDown
                                  ? 'text-emerald-700'
                                  : 'text-slate-500'
                            }`}
                          >
                            {isUp ? (
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            ) : isDown ? (
                              <ArrowDownRight className="w-3.5 h-3.5" />
                            ) : null}
                            {formatTend(activeChange)}
                          </span>
                          {!isConsumer && (
                            <div className="text-xs font-mono text-slate-500 tabular-nums">
                              {isTendero
                                ? `Margen +${spreadPct.toFixed(0)}%`
                                : `Brecha +${spreadPct.toFixed(0)}%`}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Middle row: 3-column metrics */}
                      {isConsumer ? (
                        <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                          <div className="min-w-0">
                            <div className="text-xs text-slate-500 truncate">
                              {effectiveUnitMode === 'libra'
                                ? 'Precio / lb (500 g)'
                                : 'Precio / kg'}
                            </div>
                            <div className={`font-mono font-bold ${isConsumer ? theme.textClass : 'text-slate-900'} tabular-nums truncate`}>
                              {formatCurrency(retailDisplay)}
                            </div>
                            <div className="font-mono text-xs text-slate-500 tabular-nums truncate">Precio estimado · no oficial</div>
                            {isConsumer && lineaTiendas(p.tiendas) && <div className="text-[11px] text-sky-800 truncate">Supermercado: {lineaTiendas(p.tiendas)}</div>}
                            {isTendero && lineaTiendasMayor(p.tiendas) && <div className="text-[11px] text-sky-800 truncate">Al por mayor: {lineaTiendasMayor(p.tiendas)}</div>}
                            <div className="font-mono text-xs text-slate-400 tabular-nums truncate">
                              {effectiveUnitMode === 'libra'
                                ? `${formatCurrency(p.retailPrice)}/kg`
                                : `${formatCurrency(pricePerPound(p.retailPrice))}/lb`}
                            </div>
                          </div>

                          <div className="min-w-0">
                            <div className="text-xs text-slate-500 truncate">
                              Por unidad aprox.
                            </div>
                            {individualRetailPrice !== null && p.individualUnit ? (
                              <>
                                <div className="font-mono font-semibold text-slate-800 tabular-nums truncate">
                                  {formatCurrency(individualRetailPrice)}
                                </div>
                                <div className="text-xs text-slate-400 truncate">
                                  {p.individualUnit.avgGrams >= 1000
                                    ? `~${(p.individualUnit.avgGrams / 1000).toFixed(1)} kg`
                                    : `~${p.individualUnit.avgGrams} g`}
                                </div>
                              </>
                            ) : (
                              <div className="text-xs text-slate-400 mt-0.5">
                                Por peso
                              </div>
                            )}
                          </div>

                          <div className="text-right min-w-0">
                            <div className="text-xs text-slate-500 truncate">
                              Nutrición (100 g)
                            </div>
                            <div className="font-mono font-semibold text-slate-800 tabular-nums truncate">
                              {p.nutrition.sinDato ? 'Sin dato' : `${p.nutrition.caloriesKcal} kcal`}
                            </div>
                            <div className="font-mono text-xs text-slate-500 tabular-nums truncate">
                              {p.nutrition.sinDato ? 'TCAC-ICBF' : `${p.nutrition.proteinG.toFixed(1)} g prot`}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                          <div className="min-w-0">
                            <div className="text-xs text-slate-500 truncate">
                              {effectiveUnitMode === 'empaque'
                                ? isTendero
                                  ? 'Costo empaque'
                                  : 'Empaque May.'
                                : effectiveUnitMode === 'libra'
                                  ? isTendero
                                    ? 'Compra / lb'
                                    : 'Mayorista / lb'
                                  : isTendero
                                    ? 'Compra / kg'
                                    : 'Mayorista / kg'}
                            </div>
                            <div className={`font-mono font-bold ${theme.textClass} tabular-nums truncate`}>
                              {formatCurrency(wholesaleDisplay)}
                            </div>
                            <div className="font-mono text-xs text-slate-500 tabular-nums truncate">{etiquetaFuente(p)}{lineaCorabastos(p.corabastos) && <span className="block text-[11px] text-slate-500">{lineaCorabastos(p.corabastos)}</span>}{lineaSipsaDiario(p.sipsaDiario) && <span className="block text-[11px] text-slate-500">{lineaSipsaDiario(p.sipsaDiario)}</span>}</div>
                          </div>

                          <div className="min-w-0">
                            <div className="text-xs text-slate-500 truncate">
                              {isTendero
                                ? effectiveUnitMode === 'libra'
                                  ? 'Venta / lb'
                                  : 'Venta / kg'
                                : effectiveUnitMode === 'libra'
                                  ? 'Consumidor / lb'
                                  : 'Consumidor / kg'}
                            </div>
                            <div className="font-mono font-bold text-slate-900 tabular-nums truncate">
                              {formatCurrency(retailDisplay)}
                            </div>
                            <div className="font-mono text-xs text-slate-500 tabular-nums truncate">Precio estimado · no oficial</div>
                            {isConsumer && lineaTiendas(p.tiendas) && <div className="text-[11px] text-sky-800 truncate">Supermercado: {lineaTiendas(p.tiendas)}</div>}
                            {isTendero && lineaTiendasMayor(p.tiendas) && <div className="text-[11px] text-sky-800 truncate">Al por mayor: {lineaTiendasMayor(p.tiendas)}</div>}
                            <div className={`font-mono text-xs ${isTendero ? theme.textClass : 'text-slate-500'} tabular-nums truncate`}>
                              {isTendero
                                ? `Margen +${formatCurrency(marginDisplay)}`
                                : effectiveUnitMode === 'libra'
                                  ? `${formatCurrency(p.retailPrice)}/kg`
                                  : `${formatCurrency(pricePerPound(p.retailPrice))}/lb`}
                            </div>
                          </div>

                          <div className="text-right min-w-0">
                            <div className="text-xs text-slate-500 truncate">
                              Prom. indiv.
                            </div>
                            {individualRetailPrice !== null && p.individualUnit ? (
                              <>
                                <div className="font-mono font-semibold text-slate-800 tabular-nums truncate">
                                  {formatCurrency(individualRetailPrice)}
                                </div>
                                <div className="text-xs text-slate-400 truncate">
                                  {p.individualUnit.avgGrams >= 1000
                                    ? `~${(p.individualUnit.avgGrams / 1000).toFixed(1)} kg`
                                    : `~${p.individualUnit.avgGrams} g`}
                                </div>
                              </>
                            ) : (
                              <div className="text-xs text-slate-400 mt-0.5">
                                Por peso
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Bottom action bar (thumb-friendly 40px targets) */}
                      <div className="grid grid-cols-2 sm:flex items-center gap-1.5 sm:gap-2 pt-1">
                        {isConsumer && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleListItem(p.id);
                            }}
                            className={`flex-1 inline-flex items-center justify-center gap-1 min-h-[38px] px-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                              selectedListProductIds.has(p.id)
                                ? theme.primaryBtnClass
                                : 'text-slate-700 border border-slate-200 bg-white'
                            }`}
                          >
                            {selectedListProductIds.has(p.id)
                              ? 'En lista ✓'
                              : '+ Lista'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleCompare(p.id);
                          }}
                          className={`flex-1 inline-flex items-center justify-center gap-1.5 min-h-[38px] px-2.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                            isSecondary
                              ? 'bg-indigo-600 text-white'
                              : isPrimary
                                ? theme.primaryBtnClass
                                : 'text-slate-700 border border-slate-200 bg-white'
                          }`}
                        >
                          <GitCompareArrows className="w-3.5 h-3.5" />
                          {isPrimary
                            ? 'Base'
                            : isSecondary
                              ? 'Quitar'
                              : 'Comparar'}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectProduct(p.id);
                            document
                              .getElementById('dashboard-inspector')
                              ?.scrollIntoView({ behavior: 'smooth' });
                          }}
                          className="flex-1 inline-flex items-center justify-center min-h-[38px] px-2.5 text-xs font-medium text-slate-700 border border-slate-200 bg-white rounded-lg cursor-pointer"
                        >
                          Gráfico
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onInspectProduct(p);
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1 min-h-[38px] px-2.5 text-xs font-medium text-slate-800 bg-slate-100 rounded-lg cursor-pointer"
                        >
                          {isConsumer ? 'Ver guía' : 'Ficha'}
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop / Tablet High-Density Comparison Table */}
              <div className="hidden md:block overflow-x-auto max-h-[540px] overflow-y-auto">
                <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                    <th className="py-2.5 pl-4 pr-2">
                      <button
                        type="button"
                        onClick={() => handleSort('name')}
                        className="hover:text-slate-900 cursor-pointer whitespace-nowrap"
                      >
                        {isConsumer ? 'Alimento / Temporada' : 'Producto / Temporada'}
                      </button>
                    </th>
                    {!isConsumer && (
                      <th className="py-2.5 px-2 text-right">
                        <button
                          type="button"
                          onClick={() => handleSort('wholesale')}
                          className="hover:text-slate-900 cursor-pointer whitespace-nowrap"
                        >
                          {effectiveUnitMode === 'kg'
                            ? isTendero
                              ? 'Compra / kg'
                              : 'Mayorista / kg'
                            : effectiveUnitMode === 'libra'
                              ? isTendero
                                ? 'Compra / lb'
                                : 'Mayorista / lb'
                              : isTendero
                                ? 'Costo empaque'
                                : 'Empaque May.'}
                        </button>
                      </th>
                    )}
                    <th className="py-2.5 px-2 text-right">
                      <button
                        type="button"
                        onClick={() => handleSort('retail')}
                        className="hover:text-slate-900 cursor-pointer whitespace-nowrap"
                      >
                        {isConsumer
                          ? effectiveUnitMode === 'libra'
                            ? 'Precio / lb'
                            : 'Precio / kg'
                          : isTendero
                            ? effectiveUnitMode === 'libra'
                              ? 'Venta sug. / lb'
                              : 'Venta sug. / kg'
                            : effectiveUnitMode === 'libra'
                              ? 'Consumidor / lb'
                              : 'Consumidor / kg'}
                      </button>
                    </th>
                    <th className="py-2.5 px-2 text-right whitespace-nowrap">
                      Prom. indiv.
                    </th>
                    {isConsumer ? (
                      <th className="py-2.5 px-2 text-right whitespace-nowrap">
                        Nutrición (100 g)
                      </th>
                    ) : (
                      <th className="py-2.5 px-2 text-right">
                        <button
                          type="button"
                          onClick={() => handleSort('spread')}
                          className="hover:text-slate-900 cursor-pointer whitespace-nowrap"
                        >
                          {isTendero ? 'Margen bruto' : 'Brecha'}
                        </button>
                      </th>
                    )}
                    <th className="py-2.5 px-2 text-right">
                      <button
                        type="button"
                        onClick={() => handleSort('change')}
                        className="hover:text-slate-900 cursor-pointer whitespace-nowrap"
                      >
                        {isConsumer ? 'Tendencia' : 'Tendencia'}
                      </button>
                    </th>
                    {isMayorista && (
                      <th className="py-2.5 px-2 hidden 2xl:table-cell text-center">
                        14d
                      </th>
                    )}
                    <th className="py-2.5 pl-2 pr-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredProducts.map((p) => {
                    const isPrimary = selectedProduct?.id === p.id;
                    const isSecondary = compareProduct?.id === p.id;
                    const seasonMeta = SEASON_STATUS_META[p.seasonStatus];
                    const spreadPct = formatSpreadPct(
                      p.wholesalePrice,
                      p.retailPrice
                    );
                    const wholesaleDisplay =
                      effectiveUnitMode === 'kg'
                        ? p.wholesalePrice
                        : effectiveUnitMode === 'libra'
                          ? pricePerPound(p.wholesalePrice)
                          : p.wholesalePrice * p.wholesalePackKg;
                    const prevWholesaleDisplay =
                      effectiveUnitMode === 'kg'
                        ? p.previousWholesalePrice
                        : effectiveUnitMode === 'libra'
                          ? pricePerPound(p.previousWholesalePrice)
                          : p.previousWholesalePrice * p.wholesalePackKg;
                    const retailDisplay =
                      effectiveUnitMode === 'libra'
                        ? pricePerPound(p.retailPrice)
                        : p.retailPrice;
                    const prevRetailDisplay =
                      effectiveUnitMode === 'libra'
                        ? pricePerPound(p.previousRetailPrice)
                        : p.previousRetailPrice;
                    const timeAgoLabel = formatTimeAgo(p.lastUpdated);
                    const marginDisplay =
                      effectiveUnitMode === 'libra'
                        ? pricePerPound(p.retailPrice) - pricePerPound(p.wholesalePrice)
                        : p.retailPrice - p.wholesalePrice;
                    const individualRetailPrice = computeIndividualPrice(
                      p.retailPrice,
                      p.individualUnit
                    );
                    const deltaDirection =
                      p.wholesalePrice > p.previousWholesalePrice
                        ? 'animate-flash-up'
                        : p.wholesalePrice < p.previousWholesalePrice
                          ? 'animate-flash-down'
                          : '';

                    const activeChange = isConsumer
                      ? p.change24hRetail
                      : p.change24hWholesale;
                    const isUp = activeChange > 0;
                    const isDown = activeChange < 0;

                    return (
                      <tr
                        key={p.id}
                        onClick={() => {
                          if (p.id === compareProductId) {
                            setCompareProductId(selectedProduct?.id ?? null);
                          }
                          onSelectProduct(p.id);
                        }}
                        className={`transition-colors cursor-pointer ${deltaDirection} ${
                          isPrimary
                            ? theme.rowSelectedClass
                            : isSecondary
                              ? 'bg-indigo-50/55'
                              : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <td className="py-3 pl-4 pr-2">
                          <div className="flex items-center gap-2.5 min-w-[165px]">
                            <ProduceVisual product={p} size="sm" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-medium text-slate-900 truncate">
                                  {p.name}{!p.verified && <span className="ap-sindato">sin dato oficial</span>}
                                </span>
                                {isPrimary && (
                                  <span className={`font-mono text-xs font-semibold ${theme.textClass} shrink-0`}>
                                    [1]
                                  </span>
                                )}
                                {isSecondary && (
                                  <span className="font-mono text-xs font-semibold text-indigo-700 shrink-0">
                                    [2]
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 text-xs text-slate-500 truncate">
                                <span className={seasonMeta.textClass}>
                                  {p.sinCalendario ? 'Sin dato' : seasonMeta.shortLabel}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">
                                  {isConsumer ? p.category : p.wholesaleMinUnit}
                                </span>
                              </div>
                            </div>
                          </div>
                        </td>

                        {!isConsumer && (
                          <td className={`py-3 px-2 text-right font-mono font-semibold ${theme.textClass} tabular-nums whitespace-nowrap`}>
                            <div>{formatCurrency(wholesaleDisplay)}</div>
                            <div className="text-xs font-normal text-slate-500">{etiquetaFuente(p)}{lineaCorabastos(p.corabastos) && <span className="block text-[11px] text-slate-500">{lineaCorabastos(p.corabastos)}</span>}{lineaSipsaDiario(p.sipsaDiario) && <span className="block text-[11px] text-slate-500">{lineaSipsaDiario(p.sipsaDiario)}</span>}</div>
                            <div className="text-xs font-normal text-slate-400">
                              {effectiveUnitMode === 'empaque'
                                ? `${formatCurrency(p.wholesalePrice)}/kg · ${formatCurrency(pricePerPound(p.wholesalePrice))}/lb`
                                : effectiveUnitMode === 'kg'
                                  ? `${formatCurrency(pricePerPound(p.wholesalePrice))}/lb · Emp ${formatCurrency(p.wholesalePrice * p.wholesalePackKg)}`
                                  : `${formatCurrency(p.wholesalePrice)}/kg · Emp ${formatCurrency(p.wholesalePrice * p.wholesalePackKg)}`}
                            </div>
                          </td>
                        )}

                        <td className={`py-3 px-2 text-right font-mono font-semibold ${isConsumer ? theme.textClass : 'text-slate-900'} tabular-nums whitespace-nowrap`}>
                          <div>{formatCurrency(retailDisplay)}</div>
                          <div className="text-xs font-normal text-slate-500">Precio estimado · no oficial</div>
                          {isConsumer && lineaTiendas(p.tiendas) && <div className="text-[11px] text-sky-800 truncate">Supermercado: {lineaTiendas(p.tiendas)}</div>}
                          {isTendero && lineaTiendasMayor(p.tiendas) && <div className="text-[11px] text-sky-800 truncate">Al por mayor: {lineaTiendasMayor(p.tiendas)}</div>}
                          <div className="text-xs font-normal text-slate-400">
                            {effectiveUnitMode === 'libra'
                              ? `${formatCurrency(p.retailPrice)}/kg`
                              : `${formatCurrency(pricePerPound(p.retailPrice))}/lb`}
                          </div>
                        </td>

                        <td className="py-3 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                          {individualRetailPrice !== null && p.individualUnit ? (
                            <div>
                              <div className="font-semibold text-slate-800">
                                {formatCurrency(individualRetailPrice)}
                              </div>
                              <div className="text-xs text-slate-400 font-sans">
                                {p.individualUnit.avgGrams >= 1000
                                  ? `~${(p.individualUnit.avgGrams / 1000).toFixed(1)} kg`
                                  : `~${p.individualUnit.avgGrams} g`}
                              </div>
                            </div>
                          ) : (
                            <span className="text-xs font-sans text-slate-400">
                              Por peso
                            </span>
                          )}
                        </td>

                        {isConsumer ? (
                          <td className="py-3 px-2 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                            <div>{p.nutrition.sinDato ? 'Sin dato' : `${p.nutrition.caloriesKcal} kcal`}</div>
                            <div className="text-xs text-slate-400">
                              {p.nutrition.sinDato ? 'TCAC-ICBF' : `${p.nutrition.proteinG.toFixed(1)} g prot`}
                            </div>
                          </td>
                        ) : (
                          <td className="py-3 px-2 text-right font-mono text-slate-600 tabular-nums whitespace-nowrap">
                            {isTendero ? (
                              <div>
                                <div className={`font-semibold ${theme.textClass}`}>
                                  +{formatCurrency(marginDisplay)}
                                </div>
                                <div className="text-xs text-slate-400">
                                  +{spreadPct.toFixed(0)}%
                                </div>
                              </div>
                            ) : (
                              <span>+{spreadPct.toFixed(0)}%</span>
                            )}
                          </td>
                        )}

                        <td className="py-3 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                          <span
                            className={`inline-flex items-center justify-end gap-0.5 font-medium ${
                              isUp
                                ? 'text-rose-700'
                                : isDown
                                  ? 'text-emerald-700'
                                  : 'text-slate-500'
                            }`}
                          >
                            {isUp ? (
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            ) : isDown ? (
                              <ArrowDownRight className="w-3.5 h-3.5" />
                            ) : null}
                            {formatTend(activeChange)}
                          </span>
                        </td>

                        {isMayorista && (
                          <td className="py-3 px-2 hidden 2xl:table-cell">
                            <div className="flex justify-center">
                              <PriceSparkline
                                points={p.dailyHistory}
                                positiveTrend={p.change24hWholesale > 0}
                              />
                            </div>
                          </td>
                        )}

                        <td className="py-3 pl-2 pr-4 text-right">
                          <div className="inline-flex items-center gap-1.5 justify-end">
                            {isConsumer && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleListItem(p.id);
                                }}
                                className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                  selectedListProductIds.has(p.id)
                                    ? theme.primaryBtnClass
                                    : 'text-slate-600 border border-slate-200 bg-white hover:bg-slate-50 hover:text-slate-900'
                                }`}
                              >
                                {selectedListProductIds.has(p.id)
                                  ? 'En lista ✓'
                                  : '+ Lista'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleCompare(p.id);
                              }}
                              title={
                                isSecondary
                                  ? 'Quitar de la comparación'
                                  : isPrimary
                                    ? 'Producto principal en el gráfico'
                                    : 'Comparar junto al producto principal'
                              }
                              className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                isSecondary
                                  ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                                  : isPrimary
                                    ? theme.primaryBtnClass
                                    : 'text-slate-600 border border-slate-200 bg-white hover:bg-slate-50 hover:text-slate-900'
                              }`}
                            >
                              <GitCompareArrows className="w-3 h-3" />
                              {isPrimary
                                ? 'Base'
                                : isSecondary
                                  ? 'Quitar'
                                  : 'Comparar'}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onInspectProduct(p);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/70 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              {isConsumer ? 'Guía' : 'Ficha'}
                              <ChevronRight className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
            </>
          ))}
        </section>

        {/* Right Analytical Preview Panel (5 cols on xl) */}
        {selectedProduct && (
          <section
            id="dashboard-inspector"
            className={`xl:col-span-5 min-w-0 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 ${inspectorMin ? '' : 'space-y-5'} scroll-mt-32 xl:sticky xl:top-[132px] xl:max-h-[calc(100vh-148px)] xl:overflow-y-auto ap-scroll ${theme.sectionBorderClass}`}
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="min-w-0 flex items-center gap-2 text-xs">
                <span className={`w-2 h-2 rounded-full shrink-0 ${theme.dotClass}`} aria-hidden="true" />
                <span className="font-semibold text-slate-900 truncate">
                  {compareProduct
                    ? `${selectedProduct.name} vs ${compareProduct.name}`
                    : selectedProduct.name}
                </span>
                {inspectorMin && (
                  <span className={`font-mono font-semibold tabular-nums shrink-0 ${theme.textClass}`}>
                    {formatCurrency(
                      unitScale === 'libra'
                        ? pricePerPound(isConsumer ? selectedProduct.retailPrice : selectedProduct.wholesalePrice)
                        : isConsumer
                          ? selectedProduct.retailPrice
                          : selectedProduct.wholesalePrice
                    )}
                    {unitScale === 'libra' ? '/lb' : '/kg'}
                  </span>
                )}
              </div>
              <MinimizeWindowButton
                minimized={inspectorMin}
                onToggle={toggleInspectorMin}
                title="Detalle y gráfico"
              />
            </div>

            {!inspectorMin && (
              <>
            {compareProduct ? (
              /* Dual-product comparison header */
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-slate-900 inline-flex items-center gap-1.5">
                    <GitCompareArrows className={`w-4 h-4 shrink-0 ${theme.textClass}`} />
                    Comparativa simultánea (2 productos)
                  </div>
                  <button
                    type="button"
                    onClick={() => setCompareProductId(null)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <X className="w-3 h-3" />
                    Cerrar comparación
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                  {/* Product A card */}
                  <div className={`p-3 rounded-lg border ${theme.softCardClass}`}>
                    <div className="flex items-center justify-between gap-1.5">
                      <span className={`font-mono text-xs font-semibold ${theme.textClass}`}>
                        Producto 1
                      </span>
                      <button
                        type="button"
                        onClick={() => onInspectProduct(selectedProduct)}
                        className="text-xs text-slate-600 hover:text-slate-900 underline cursor-pointer"
                      >
                        Ficha
                      </button>
                    </div>
                    <div className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                      {selectedProduct.name}
                    </div>
                    <div className="mt-2 space-y-1 text-xs font-mono tabular-nums">
                      {!isConsumer && (
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500 font-sans">
                            {isTendero ? 'Compra:' : 'Mayorista:'}
                          </span>
                          <span className={`font-semibold ${theme.textClass}`}>
                            {formatCurrency(
                              unitScale === 'libra'
                                ? pricePerPound(selectedProduct.wholesalePrice)
                                : selectedProduct.wholesalePrice
                            )}
                            {unitScale === 'libra' ? '/lb' : '/kg'}
                          </span>
                        </div>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 font-sans">
                          {isConsumer ? 'Precio hogar:' : isTendero ? 'Venta sug.:' : 'Consumidor:'}
                        </span>
                        <span className={`font-semibold ${isConsumer ? theme.textClass : 'text-slate-900'}`}>
                          {formatCurrency(
                            unitScale === 'libra'
                              ? pricePerPound(selectedProduct.retailPrice)
                              : selectedProduct.retailPrice
                          )}
                          {unitScale === 'libra' ? '/lb' : '/kg'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="font-sans">
                          {unitScale === 'libra' ? 'Por kg:' : 'Por libra:'}
                        </span>
                        <span>
                          {unitScale === 'libra'
                            ? `${formatCurrency(selectedProduct.retailPrice)}/kg`
                            : `${formatCurrency(pricePerPound(selectedProduct.retailPrice))}/lb`}
                        </span>
                      </div>
                      {!isConsumer && (
                        <div className={`flex items-center justify-between text-xs ${theme.textDarkClass}`}>
                          <span className="font-sans">Empaque ({selectedProduct.wholesalePackKg} kg):</span>
                          <span>
                            {formatCurrency(
                              selectedProduct.wholesalePrice * selectedProduct.wholesalePackKg
                            )}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Product B card */}
                  <div className="p-3 rounded-lg bg-indigo-50/55 border border-indigo-200/70">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-mono text-xs font-semibold text-indigo-700">
                        Producto 2
                      </span>
                      <button
                        type="button"
                        onClick={() => onInspectProduct(compareProduct)}
                        className="text-xs text-slate-600 hover:text-slate-900 underline cursor-pointer"
                      >
                        {isConsumer ? 'Ver guía' : 'Ficha'}
                      </button>
                    </div>
                    <div className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                      {compareProduct.name}
                    </div>
                    <div className="mt-2 space-y-1 text-xs font-mono tabular-nums">
                      {!isConsumer && (
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500 font-sans">
                            {isTendero ? 'Compra:' : 'Mayorista:'}
                          </span>
                          <span className="font-semibold text-violet-700">
                            {formatCurrency(
                              unitScale === 'libra'
                                ? pricePerPound(compareProduct.wholesalePrice)
                                : compareProduct.wholesalePrice
                            )}
                            {unitScale === 'libra' ? '/lb' : '/kg'}
                          </span>
                        </div>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 font-sans">
                          {isConsumer ? 'Precio hogar:' : isTendero ? 'Venta sug.:' : 'Consumidor:'}
                        </span>
                        <span className="font-semibold text-indigo-700">
                          {formatCurrency(
                            unitScale === 'libra'
                              ? pricePerPound(compareProduct.retailPrice)
                              : compareProduct.retailPrice
                          )}
                          {unitScale === 'libra' ? '/lb' : '/kg'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="font-sans">
                          {unitScale === 'libra' ? 'Por kg:' : 'Por libra:'}
                        </span>
                        <span>
                          {unitScale === 'libra'
                            ? `${formatCurrency(compareProduct.retailPrice)}/kg`
                            : `${formatCurrency(pricePerPound(compareProduct.retailPrice))}/lb`}
                        </span>
                      </div>
                      {!isConsumer && (
                        <div className="flex items-center justify-between text-xs text-sky-800">
                          <span className="font-sans">Empaque ({compareProduct.wholesalePackKg} kg):</span>
                          <span>
                            {formatCurrency(
                              compareProduct.wholesalePrice * compareProduct.wholesalePackKg
                            )}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Single product header + channel bar */
              <>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <ProduceVisual product={selectedProduct} size="md" />
                    <div className="min-w-0">
                      <div className="text-xs text-slate-500">
                        {selectedProduct.category} ·{' '}
                        <span
                          className={
                            SEASON_STATUS_META[selectedProduct.seasonStatus]
                              .textClass
                          }
                        >
                          {
                            SEASON_STATUS_META[selectedProduct.seasonStatus]
                              .label
                          }
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-slate-900 truncate">
                        {selectedProduct.name}
                      </h3>
                      <div className="text-xs text-slate-500 truncate">
                        {selectedProduct.seasonWindow}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenAlertModal(selectedProduct)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <BellPlus className="w-3.5 h-3.5" />
                    Alertar
                  </button>
                </div>

                {isConsumer ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100">
                    <div className={`p-3 rounded-lg border ${theme.softCardClass}`}>
                      <div className="text-xs text-slate-600">
                        Precio promedio en tienda ({selectedProduct.retailUnit})
                      </div>
                      <div className={`font-mono text-lg font-semibold ${theme.textClass} tabular-nums mt-0.5`}>
                        {formatCurrency(
                          unitScale === 'libra'
                            ? pricePerPound(selectedProduct.retailPrice)
                            : selectedProduct.retailPrice
                        )}
                        {unitScale === 'libra' ? '/lb (500 g)' : '/kg'}
                      </div>
                      <div className="text-xs font-mono text-slate-600 tabular-nums mt-0.5">Precio estimado · no oficial</div>
                      {isConsumer && lineaTiendas(selectedProduct.tiendas) && <div className="text-[11px] text-sky-800 truncate">Supermercado: {lineaTiendas(selectedProduct.tiendas)}</div>}
                      {isTendero && lineaTiendasMayor(selectedProduct.tiendas) && <div className="text-[11px] text-sky-800 truncate">Al por mayor: {lineaTiendasMayor(selectedProduct.tiendas)}</div>}
                      <div className="text-xs font-mono text-slate-500 tabular-nums mt-0.5">
                        {unitScale === 'libra'
                          ? `Por kg: ${formatCurrency(selectedProduct.retailPrice)}`
                          : `Libra (500 g): ${formatCurrency(pricePerPound(selectedProduct.retailPrice))}`}
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/70">
                      <div className="text-xs text-slate-500">
                        {selectedProduct.individualUnit
                          ? 'Valor aprox. por pieza'
                          : 'Mejor forma de compra'}
                      </div>
                      <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums mt-0.5">
                        {selectedProduct.individualUnit
                          ? formatCurrency(
                              computeIndividualPrice(
                                selectedProduct.retailPrice,
                                selectedProduct.individualUnit
                              ) ?? 0
                            )
                          : `${formatCurrency(pricePerPound(selectedProduct.retailPrice))}/lb`}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5 truncate">
                        {selectedProduct.individualUnit
                          ? selectedProduct.individualUnit.label
                          : `Venta por peso en ${selectedProduct.retailUnit}`}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100">
                    <div className={`p-3 rounded-lg border ${theme.softCardClass}`}>
                      <div className="text-xs text-slate-600">
                        {isTendero
                          ? `Costo surtido (${selectedProduct.wholesaleMinUnit})`
                          : `Compra mayorista (${selectedProduct.wholesaleMinUnit})`}
                      </div>
                      <div className={`font-mono text-lg font-semibold ${theme.textClass} tabular-nums mt-0.5`}>
                        {effectiveUnitMode === 'empaque' ? (
                          <>
                            {formatCurrency(
                              selectedProduct.wholesalePrice * selectedProduct.wholesalePackKg
                            )}
                            <span className="text-xs font-normal text-slate-500">
                              {' '}
                              / empaque
                            </span>
                          </>
                        ) : (
                          <>
                            {formatCurrency(
                              unitScale === 'libra'
                                ? pricePerPound(selectedProduct.wholesalePrice)
                                : selectedProduct.wholesalePrice
                            )}
                            {unitScale === 'libra' ? '/lb' : '/kg'}
                          </>
                        )}
                      </div>
                      <div className="text-xs font-mono text-slate-600 tabular-nums mt-0.5">{etiquetaFuente(selectedProduct)}{lineaCorabastos(selectedProduct.corabastos) && <span className="block text-[11px] text-slate-500">{lineaCorabastos(selectedProduct.corabastos)}</span>}{lineaSipsaDiario(selectedProduct.sipsaDiario) && <span className="block text-[11px] text-slate-500">{lineaSipsaDiario(selectedProduct.sipsaDiario)}</span>}</div>
                      <div className="text-xs font-mono text-slate-500 tabular-nums mt-0.5">
                        Empaque ({selectedProduct.wholesalePackKg} kg):{' '}
                        <span className={`font-semibold ${theme.textDarkClass}`}>
                          {formatCurrency(
                            selectedProduct.wholesalePrice * selectedProduct.wholesalePackKg
                          )}
                        </span>{' '}
                        · Lb: {formatCurrency(pricePerPound(selectedProduct.wholesalePrice))}
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/70">
                      <div className="text-xs text-slate-500">
                        {isTendero
                          ? `Venta sugerida (${selectedProduct.retailUnit})`
                          : `Consumidor final (${selectedProduct.retailUnit})`}
                      </div>
                      <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums mt-0.5">
                        {formatCurrency(
                          unitScale === 'libra'
                            ? pricePerPound(selectedProduct.retailPrice)
                            : selectedProduct.retailPrice
                        )}
                        {unitScale === 'libra' ? '/lb' : '/kg'}
                      </div>
                      <div className="text-xs font-mono text-slate-500 tabular-nums mt-0.5">Precio estimado · no oficial</div>
                      {isConsumer && lineaTiendas(selectedProduct.tiendas) && <div className="text-[11px] text-sky-800 truncate">Supermercado: {lineaTiendas(selectedProduct.tiendas)}</div>}
                      {isTendero && lineaTiendasMayor(selectedProduct.tiendas) && <div className="text-[11px] text-sky-800 truncate">Al por mayor: {lineaTiendasMayor(selectedProduct.tiendas)}</div>}
                      <div className="text-xs font-mono text-slate-600 tabular-nums mt-0.5">
                        {isTendero ? (
                          <>
                            Margen: +
                            {formatCurrency(
                              (selectedProduct.retailPrice - selectedProduct.wholesalePrice) *
                                (unitScale === 'libra' ? 0.5 : 1)
                            )}{' '}
                            (+
                            {formatSpreadPct(
                              selectedProduct.wholesalePrice,
                              selectedProduct.retailPrice
                            ).toFixed(0)}
                            %)
                          </>
                        ) : (
                          <>
                            Libra (500 g):{' '}
                            {formatCurrency(pricePerPound(selectedProduct.retailPrice))} ·
                            Brecha: +
                            {formatSpreadPct(
                              selectedProduct.wholesalePrice,
                              selectedProduct.retailPrice
                            ).toFixed(0)}
                            %
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Individual average & quick nutrition summary */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-100">
                  <div>
                    <div className="text-xs text-slate-500">
                      Valor promedio individual (consumidor)
                    </div>
                    {selectedProduct.individualUnit ? (
                      <div className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(
                          computeIndividualPrice(
                            selectedProduct.retailPrice,
                            selectedProduct.individualUnit
                          ) ?? 0
                        )}{' '}
                        <span className="font-sans font-normal text-slate-600">
                          · {selectedProduct.individualUnit.label}
                        </span>
                      </div>
                    ) : (
                      <div className="mt-0.5 text-slate-500">
                        Venta por peso (no aplica pieza individual)
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="text-xs text-slate-500">
                      Nutrición ({selectedProduct.nutrition.servingBasis})
                    </div>
                    <div className="mt-0.5 font-mono text-slate-800 tabular-nums">
                      {selectedProduct.nutrition.sinDato
                        ? 'Sin dato en la TCAC 2015 (ICBF)'
                        : `${selectedProduct.nutrition.caloriesKcal} kcal · ${selectedProduct.nutrition.proteinG}g prot · ${selectedProduct.nutrition.carbsG}g carb · ${selectedProduct.nutrition.fatG}g grasa`}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Quick second-product selector + timeframe + channel controls */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <label
                    htmlFor="dashboard-compare-select"
                    className="text-xs font-medium text-slate-600 whitespace-nowrap shrink-0"
                  >
                    Comparar con:
                  </label>
                  <select
                    id="dashboard-compare-select"
                    value={compareProduct?.id ?? ''}
                    onChange={(e) =>
                      setCompareProductId(e.target.value || null)
                    }
                    className={`flex-1 sm:flex-initial min-w-0 max-w-full min-h-[38px] px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 sm:max-w-[185px] ${theme.ringFocusClass}`}
                  >
                    <option value="">Ninguno (solo 1)</option>
                    {products
                      .filter((p) => p.id !== selectedProduct.id)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}{!p.verified && <span className="ap-sindato">sin dato oficial</span>}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="grid grid-cols-5 sm:flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
                  {(['3M', '6M', '1A', '3A'] as ChartTimeframe[]).map(
                    (tf) => (
                      <button
                        key={tf}
                        type="button"
                        onClick={() => setChartTimeframe(tf)}
                        className={`px-2 py-1.5 min-h-[34px] text-xs font-mono font-medium rounded-md transition-colors cursor-pointer ${
                          chartTimeframe === tf
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {tf}
                      </button>
                    )
                  )}
                </div>
              </div>

              {compareProduct && !isConsumer && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-xs text-slate-500">
                    Curvas mostradas:
                  </span>
                  <div className="grid grid-cols-3 sm:flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
                    {(
                      [
                        { id: 'all', label: 'Ambos' },
                        { id: 'wholesale', label: isTendero ? 'Compra' : 'Mayorista' },
                        { id: 'retail', label: isTendero ? 'Venta' : 'Consumidor' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setChartChannelFilter(opt.id)}
                        className={`px-2 py-1.5 min-h-[34px] text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          chartChannelFilter === opt.id
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <HistoricalPriceChart
                sector={sector}
                product={selectedProduct}
                compareProduct={compareProduct}
                timeframe={chartTimeframe}
                height={245}
                showSeasonalAvg={!isConsumer}
                channelFilter={
                  isConsumer
                    ? 'retail'
                    : compareProduct
                      ? chartChannelFilter
                      : 'all'
                }
                unitScale={unitScale}
              />
            </div>

            {/* Quick characteristics footer */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="text-slate-600 truncate">
                <span className="font-medium text-slate-900">Origen: </span>
                {selectedProduct.characteristics.originRegions
                  .slice(0, 2)
                  .join(', ')}
              </div>
              <button
                type="button"
                onClick={() => onInspectProduct(selectedProduct)}
                className={`${theme.textHoverClass} font-medium whitespace-nowrap shrink-0 py-1 cursor-pointer`}
              >
                {isConsumer
                  ? 'Ver guía, nutrición y conservación →'
                  : 'Ver ficha, nutrición y calendario →'}
              </button>
            </div>
              </>
            )}
          </section>
        )}
      </div>

      {/* Movimiento del mercado */}
      <MarketMovementSection
        sector={sector}
        products={products}
        recentMovements={recentMovements}
        onSelectProduct={onSelectProduct}
        unitScale={unitScale}
      />
    </div>
  );
}
