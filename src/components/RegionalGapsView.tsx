import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Eye,
  MapPin,
  MapPinned,
  Scale,
  TrendingUp,
  Truck,
} from 'lucide-react';
import type {
  AgriculturalProduct,
  ColombiaRegionId,
  MarketSector,
  ProductCategory,
  RegionalPriceEntry,
} from '../types/market.ts';
import {
  formatCurrency,
  formatPct,
  formatSpreadPct,
  pricePerPound,
} from '../utils/formatters.ts';
import { SECTOR_THEME } from '../utils/sectorTheme.ts';
import {
  MinimizeWindowButton,
  useWindowMinimized,
} from './WindowControls.tsx';

type PriceChannel = 'mayorista' | 'consumidor';
type UnitScale = 'kg' | 'libra' | 'pack';
type RankingSort = 'pct_desc' | 'cop_desc' | 'origin_asc';

interface RegionalGapsViewProps {
  sector?: MarketSector;
  products: AgriculturalProduct[];
  selectedProductId: string;
  onSelectProduct: (id: string) => void;
  onInspectProduct: (product: AgriculturalProduct) => void;
}

const CATEGORIES: Array<'Todas' | ProductCategory> = [
  'Todas',
  'Frutas',
  'Hortalizas',
  'Tubérculos y Raíces',
  'Granos y Legumbres',
  'Huevos y Lácteos',
  'Carnes y Pollo',
  'Pescados',
  'Procesados',
];

/**
 * Distancia vial aproximada (km) y referencia logística entre centrales de abasto de Colombia.
 */
const CORRIDOR_DISTANCE_KM: Record<
  ColombiaRegionId,
  Record<ColombiaRegionId, number>
> = {
  bogota: {
    bogota: 0,
    medellin: 418,
    cali: 462,
    barranquilla: 985,
    bucaramanga: 398,
    pereira: 315,
  },
  medellin: {
    bogota: 418,
    medellin: 0,
    cali: 415,
    barranquilla: 705,
    bucaramanga: 392,
    pereira: 212,
  },
  cali: {
    bogota: 462,
    medellin: 415,
    cali: 0,
    barranquilla: 1090,
    bucaramanga: 760,
    pereira: 205,
  },
  barranquilla: {
    bogota: 985,
    medellin: 705,
    cali: 1090,
    barranquilla: 0,
    bucaramanga: 590,
    pereira: 910,
  },
  bucaramanga: {
    bogota: 398,
    medellin: 392,
    cali: 760,
    barranquilla: 590,
    bucaramanga: 0,
    pereira: 605,
  },
  pereira: {
    bogota: 315,
    medellin: 212,
    cali: 205,
    barranquilla: 910,
    bucaramanga: 605,
    pereira: 0,
  },
};

function estimateFreightPerKg(
  fromId: ColombiaRegionId,
  toId: ColombiaRegionId,
  category: ProductCategory
): { perKg: number; distanceKm: number; coldChain: boolean } {
  if (fromId === toId) {
    return { perKg: 0, distanceKm: 0, coldChain: false };
  }
  const distanceKm = CORRIDOR_DISTANCE_KM[fromId][toId] ?? 450;
  const coldChain =
    category === 'Carnes y Pollo' ||
    category === 'Pescados' ||
    category === 'Huevos y Lácteos';
  const ratePerKmKg = coldChain
    ? 0.56
    : category === 'Granos y Legumbres'
      ? 0.28
      : 0.38;
  const baseHandling = coldChain ? 160 : 90;
  const perKg = Math.round((baseHandling + distanceKm * ratePerKmKg) / 10) * 10;
  return { perKg, distanceKm, coldChain };
}

function getScaledPrice(
  entry: RegionalPriceEntry,
  channel: PriceChannel,
  unitScale: UnitScale,
  packKg: number
): number {
  const basePerKg =
    channel === 'mayorista' ? entry.wholesalePrice : entry.retailPrice;
  if (unitScale === 'libra') return pricePerPound(basePerKg);
  if (unitScale === 'pack') return Math.round((basePerKg * packKg) / 10) * 10;
  return basePerKg;
}

function getUnitSuffix(unitScale: UnitScale, packLabel: string): string {
  if (unitScale === 'libra') return '/ lb (500 g)';
  if (unitScale === 'pack') return `/ ${packLabel}`;
  return '/ kg';
}

export function RegionalGapsView({
  sector = 'mayorista',
  products,
  selectedProductId,
  onSelectProduct,
  onInspectProduct,
}: RegionalGapsViewProps) {
  const isConsumer = sector === 'consumidor';
  const isTendero = sector === 'tendero';
  const isMayorista = sector === 'mayorista';
  const theme = SECTOR_THEME[sector];

  const [channel, setChannel] = useState<PriceChannel>(() =>
    sector === 'consumidor' ? 'consumidor' : 'mayorista'
  );
  const [unitScale, setUnitScale] = useState<UnitScale>(() =>
    sector === 'mayorista' ? 'kg' : 'libra'
  );

  useEffect(() => {
    if (sector === 'consumidor') {
      setChannel('consumidor');
      setUnitScale((prev) => (prev === 'pack' ? 'libra' : prev));
    } else if (sector === 'tendero') {
      setChannel('mayorista');
      setUnitScale('libra');
    } else {
      setChannel('mayorista');
      setUnitScale('kg');
    }
  }, [sector]);

  const effectiveChannel: PriceChannel = isConsumer ? 'consumidor' : channel;
  const effectiveUnitScale: UnitScale =
    isConsumer && unitScale === 'pack' ? 'libra' : unitScale;

  const [userCityId, setUserCityId] = useState<ColombiaRegionId>(() => {
    try {
      const saved = window.localStorage.getItem('agropulso_user_city');
      if (
        saved === 'bogota' ||
        saved === 'medellin' ||
        saved === 'cali' ||
        saved === 'barranquilla' ||
        saved === 'bucaramanga' ||
        saved === 'pereira'
      ) {
        return saved;
      }
    } catch {
      // Ignore storage access errors
    }
    return 'bogota';
  });
  const [categoryFilter, setCategoryFilter] = useState<'Todas' | ProductCategory>(
    'Todas'
  );
  const [rankingSort, setRankingSort] = useState<RankingSort>('pct_desc');
  const [citiesMin, toggleCitiesMin] = useWindowMinimized('regions_cities');
  const [sideMin, toggleSideMin] = useWindowMinimized('regions_side');
  const [rankingMin, toggleRankingMin] = useWindowMinimized('regions_ranking');

  const handleCityChange = (nextCityId: ColombiaRegionId) => {
    setUserCityId(nextCityId);
    try {
      window.localStorage.setItem('agropulso_user_city', nextCityId);
    } catch {
      // Ignore storage access errors
    }
  };

  const selectedProduct = useMemo(
    () =>
      products.find((p) => p.id === selectedProductId) ?? products[0] ?? null,
    [products, selectedProductId]
  );

  const regionalStats = useMemo(() => {
    if (!selectedProduct || selectedProduct.regionalPrices.length === 0) {
      return null;
    }
    const items = selectedProduct.regionalPrices.map((reg) => {
      const value = getScaledPrice(
        reg,
        effectiveChannel,
        effectiveUnitScale,
        selectedProduct.wholesalePackKg
      );
      const valuePerKg =
        effectiveChannel === 'mayorista' ? reg.wholesalePrice : reg.retailPrice;
      return {
        ...reg,
        displayPrice: value,
        perKgPrice: valuePerKg,
      };
    });

    const sorted = [...items].sort((a, b) => a.displayPrice - b.displayPrice);
    const cheapest = sorted[0];
    const costliest = sorted[sorted.length - 1];
    const nationalAvg = Math.round(
      items.reduce((acc, r) => acc + r.displayPrice, 0) / items.length
    );
    const nationalAvgPerKg = Math.round(
      items.reduce((acc, r) => acc + r.perKgPrice, 0) / items.length
    );
    const gapCop = costliest.displayPrice - cheapest.displayPrice;
    const gapPerKg = costliest.perKgPrice - cheapest.perKgPrice;
    const gapPct =
      cheapest.perKgPrice > 0
        ? ((costliest.perKgPrice - cheapest.perKgPrice) / cheapest.perKgPrice) *
          100
        : 0;

    return {
      sorted,
      cheapest,
      costliest,
      nationalAvg,
      nationalAvgPerKg,
      gapCop,
      gapPerKg,
      gapPct,
    };
  }, [selectedProduct, effectiveChannel, effectiveUnitScale]);

  const [originRegionId, setOriginRegionId] =
    useState<ColombiaRegionId>('bogota');
  const [destRegionId, setDestRegionId] =
    useState<ColombiaRegionId>('barranquilla');

  // Auto-sync logistics calculator origin/destination to the product's cheapest and costliest hubs
  useEffect(() => {
    if (!regionalStats) return;
    setOriginRegionId(regionalStats.cheapest.regionId);
    setDestRegionId(regionalStats.costliest.regionId);
  }, [selectedProduct?.id]);

  const corridorAnalysis = useMemo(() => {
    if (!selectedProduct || !regionalStats) return null;
    const originEntry =
      regionalStats.sorted.find((r) => r.regionId === originRegionId) ??
      regionalStats.cheapest;
    const destEntry =
      regionalStats.sorted.find((r) => r.regionId === destRegionId) ??
      regionalStats.costliest;

    const grossGapPerKg = destEntry.perKgPrice - originEntry.perKgPrice;
    const grossGapPct =
      originEntry.perKgPrice > 0
        ? (grossGapPerKg / originEntry.perKgPrice) * 100
        : 0;
    const freight = estimateFreightPerKg(
      originEntry.regionId,
      destEntry.regionId,
      selectedProduct.category
    );
    const netSpreadPerKg = grossGapPerKg - freight.perKg;
    const netSpreadPack = Math.round(
      netSpreadPerKg * selectedProduct.wholesalePackKg
    );
    const grossGapPack = Math.round(
      grossGapPerKg * selectedProduct.wholesalePackKg
    );

    return {
      originEntry,
      destEntry,
      grossGapPerKg,
      grossGapPct,
      freight,
      netSpreadPerKg,
      netSpreadPack,
      grossGapPack,
    };
  }, [selectedProduct, regionalStats, originRegionId, destRegionId]);

  const rankingRows = useMemo(() => {
    const filtered = products.filter(
      (p) => categoryFilter === 'Todas' || p.category === categoryFilter
    );

    const mapped = filtered
      .map((product) => {
        if (!product.regionalPrices || product.regionalPrices.length === 0) {
          return null;
        }
        const entries = product.regionalPrices.map((r) => ({
          ...r,
          scaled: getScaledPrice(
            r,
            effectiveChannel,
            effectiveUnitScale,
            product.wholesalePackKg
          ),
          perKg: effectiveChannel === 'mayorista' ? r.wholesalePrice : r.retailPrice,
        }));
        const sorted = [...entries].sort((a, b) => a.perKg - b.perKg);
        const low = sorted[0];
        const high = sorted[sorted.length - 1];
        const gapCop = high.scaled - low.scaled;
        const gapPerKg = high.perKg - low.perKg;
        const gapPct =
          low.perKg > 0 ? ((high.perKg - low.perKg) / low.perKg) * 100 : 0;
        const avgScaled = Math.round(
          entries.reduce((acc, e) => acc + e.scaled, 0) / entries.length
        );
        return {
          product,
          low,
          high,
          gapCop,
          gapPerKg,
          gapPct,
          avgScaled,
        };
      })
      .filter((row): row is NonNullable<typeof row> => row !== null);

    mapped.sort((a, b) => {
      if (rankingSort === 'cop_desc') return b.gapCop - a.gapCop;
      if (rankingSort === 'origin_asc') return a.low.scaled - b.low.scaled;
      return b.gapPct - a.gapPct;
    });

    return mapped;
  }, [products, categoryFilter, rankingSort, effectiveChannel, effectiveUnitScale]);

  if (!selectedProduct || !regionalStats) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
        No hay datos regionales disponibles para comparar en este momento.
      </div>
    );
  }

  const unitSuffix = getUnitSuffix(effectiveUnitScale, selectedProduct.wholesaleMinUnit);
  const maxDisplayPrice = Math.max(
    ...regionalStats.sorted.map((r) => r.displayPrice)
  );
  const minBarFloor = Math.floor(regionalStats.cheapest.displayPrice * 0.72);
  const barRange = Math.max(100, maxDisplayPrice - minBarFloor);
  const avgMarkerPct = Math.max(
    4,
    Math.min(
      96,
      ((regionalStats.nationalAvg - minBarFloor) / barRange) * 100
    )
  );

  const currentCityEntry =
    regionalStats.sorted.find((r) => r.regionId === userCityId) ??
    regionalStats.sorted[0];
  const currentCityVsAvg =
    regionalStats.nationalAvgPerKg > 0
      ? ((currentCityEntry.perKgPrice - regionalStats.nationalAvgPerKg) /
          regionalStats.nationalAvgPerKg) *
        100
      : 0;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Control Header */}
      <section
        className={`bg-white border border-slate-200 rounded-xl p-4 sm:p-5 ${theme.sectionBorderClass}`}
      >
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="space-y-1 xl:max-w-md">
            <div
              className={`flex items-center gap-2 text-xs font-medium ${theme.textClass}`}
            >
              <MapPinned className="w-4 h-4 shrink-0" />
              <span>
                {isConsumer
                  ? 'Comparativa por ciudad · 6 ciudades de Colombia'
                  : 'Monitoreo territorial · 6 centrales de Colombia'}
              </span>
            </div>
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
              {isConsumer
                ? 'Precios en tu ciudad frente al resto del país'
                : '¿A cómo está en cada ciudad?'}
            </h2>
            <p className="text-xs text-slate-600">
              {isConsumer
                ? 'Consulta cuánto cuesta el mismo alimento en Bogotá, Medellín, Cali, Barranquilla, Bucaramanga y Pereira.'
                : isTendero
                  ? 'Compara el costo de surtido y precio de venta al hogar entre las seis principales plazas del país.'
                  : 'Compara cotizaciones del mismo producto entre Bogotá, Medellín, Cali, Barranquilla, Bucaramanga y Pereira para detectar sobrecostos de transporte u oportunidades en origen.'}
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:gap-3 w-full xl:w-auto min-w-0 xl:shrink-0 xl:items-end">
            {/* Ciudad donde se encuentra y precio actual */}
            <div className="w-full xl:w-auto min-w-0 bg-slate-50/90 border border-slate-200 rounded-lg px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-5">
              <div className="min-w-0">
                <label
                  htmlFor="user-city-select"
                  className="text-xs font-medium text-slate-500 flex items-center gap-1 mb-1"
                >
                  <MapPin className={`w-3.5 h-3.5 shrink-0 ${theme.textClass}`} />
                  <span>Ciudad donde te encuentras</span>
                </label>
                <select
                  id="user-city-select"
                  value={currentCityEntry.regionId}
                  onChange={(e) =>
                    handleCityChange(e.target.value as ColombiaRegionId)
                  }
                  className={`w-full sm:w-auto min-w-0 max-w-full min-h-[38px] px-2.5 text-xs font-semibold text-slate-900 bg-white border border-slate-200 rounded-md ${theme.borderFocusClass}`}
                >
                  {selectedProduct.regionalPrices.map((reg) => (
                    <option key={reg.regionId} value={reg.regionId}>
                      {isConsumer
                        ? `${reg.city} (${reg.department})`
                        : `${reg.city} · ${reg.marketName}`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:text-right border-t sm:border-t-0 sm:border-l border-slate-200 pt-2 sm:pt-0 sm:pl-4 shrink-0">
                <div className="text-xs text-slate-500">
                  {isConsumer
                    ? `Precio promedio en ${currentCityEntry.city}`
                    : `Precio en ${currentCityEntry.city} (${
                        effectiveChannel === 'mayorista'
                          ? isTendero
                            ? 'Compra'
                            : 'Mayorista'
                          : isTendero
                            ? 'Venta'
                            : 'Consumidor'
                      })`}
                </div>
                <div className="flex sm:justify-end items-baseline gap-1.5 mt-0.5">
                  <span className="font-mono text-base sm:text-lg font-bold text-slate-900 tabular-nums">
                    {formatCurrency(currentCityEntry.displayPrice)}
                  </span>
                  <span className="font-mono text-xs text-slate-500">
                    {unitSuffix}
                  </span>
                </div>
                <div
                  className={`font-mono text-xs font-medium tabular-nums ${
                    currentCityVsAvg < -0.2
                      ? 'text-emerald-700'
                      : currentCityVsAvg > 0.2
                        ? 'text-rose-700'
                        : 'text-slate-500'
                  }`}
                >
                  {formatPct(currentCityVsAvg)} vs prom. nacional
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="flex flex-col min-w-0">
                <label
                  htmlFor="region-product-select"
                  className="text-xs font-semibold text-slate-700 mb-1"
                >
                  Elige otro producto para comparar ↓
                </label>
                <select
                  id="region-product-select"
                  value={selectedProduct.id}
                  onChange={(e) => onSelectProduct(e.target.value)}
                  className={`w-full sm:w-auto min-w-0 max-w-full min-h-[44px] px-3 text-sm font-semibold text-slate-900 bg-white border-2 border-slate-400 rounded-lg shadow-sm sm:min-w-[260px] cursor-pointer ${theme.borderFocusClass}`}
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} · {p.category}
                    </option>
                  ))}
                </select>
              </div>

            {!isConsumer && (
              <div className="grid grid-cols-2 sm:inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setChannel('mayorista')}
                  className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    effectiveChannel === 'mayorista'
                      ? theme.primaryBtnClass
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isTendero ? 'Compra surtido' : 'Mayorista'}
                </button>
                <button
                  type="button"
                  onClick={() => setChannel('consumidor')}
                  className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    effectiveChannel === 'consumidor'
                      ? theme.primaryBtnClass
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isTendero ? 'Venta al público' : 'Consumidor final'}
                </button>
              </div>
            )}

            <div
              className={`grid ${
                isConsumer ? 'grid-cols-2' : 'grid-cols-3'
              } sm:inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 gap-0.5 shrink-0`}
            >
              {!isConsumer && (
                <button
                  type="button"
                  onClick={() => setUnitScale('kg')}
                  className={`px-2.5 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    effectiveUnitScale === 'kg'
                      ? theme.primaryBtnClass
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Por kg
                </button>
              )}
              <button
                type="button"
                onClick={() => setUnitScale('libra')}
                className={`px-2 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  effectiveUnitScale === 'libra'
                    ? theme.primaryBtnClass
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span className="sm:hidden">Libra (500g)</span>
                <span className="hidden sm:inline">Por libra (500 g)</span>
              </button>
              {isConsumer ? (
                <button
                  type="button"
                  onClick={() => setUnitScale('kg')}
                  className={`px-2.5 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    effectiveUnitScale === 'kg'
                      ? theme.primaryBtnClass
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Por kg
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setUnitScale('pack')}
                  className={`px-2 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    effectiveUnitScale === 'pack'
                      ? theme.primaryBtnClass
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span className="sm:hidden">Empaque</span>
                  <span className="hidden sm:inline">Empaque mayorista</span>
                </button>
              )}
            </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 KPI Strip for Selected Product (2x2 on mobile) */}
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4">
          <div className="text-xs sm:text-xs font-medium text-slate-500 truncate">
            Plaza más económica
          </div>
          <div className="mt-1 sm:mt-1.5 flex flex-wrap items-baseline justify-between gap-1">
            <span className="font-mono text-lg sm:text-xl font-bold text-emerald-700 tabular-nums">
              {formatCurrency(regionalStats.cheapest.displayPrice)}
            </span>
            <span className="font-mono text-xs sm:text-xs font-medium text-emerald-700 tabular-nums">
              {formatPct(
                ((regionalStats.cheapest.perKgPrice -
                  regionalStats.nationalAvgPerKg) /
                  regionalStats.nationalAvgPerKg) *
                  100
              )}
            </span>
          </div>
          <div className="mt-1 text-xs sm:text-xs text-slate-700 font-medium truncate">
            {regionalStats.cheapest.city} · {regionalStats.cheapest.marketName}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4">
          <div className="text-xs sm:text-xs font-medium text-slate-500 truncate">
            Plaza más costosa
          </div>
          <div className="mt-1 sm:mt-1.5 flex flex-wrap items-baseline justify-between gap-1">
            <span className="font-mono text-lg sm:text-xl font-bold text-rose-700 tabular-nums">
              {formatCurrency(regionalStats.costliest.displayPrice)}
            </span>
            <span className="font-mono text-xs sm:text-xs font-medium text-rose-700 tabular-nums">
              {formatPct(
                ((regionalStats.costliest.perKgPrice -
                  regionalStats.nationalAvgPerKg) /
                  regionalStats.nationalAvgPerKg) *
                  100
              )}
            </span>
          </div>
          <div className="mt-1 text-xs sm:text-xs text-slate-700 font-medium truncate">
            {regionalStats.costliest.city} ·{' '}
            {regionalStats.costliest.marketName}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4">
          <div className="text-xs sm:text-xs font-medium text-slate-500 truncate">
            Mayor diferencia
          </div>
          <div className="mt-1 sm:mt-1.5 flex flex-wrap items-baseline justify-between gap-1">
            <span className="font-mono text-lg sm:text-xl font-bold text-slate-900 tabular-nums">
              +{formatCurrency(regionalStats.gapCop)}
            </span>
            <span className="font-mono text-xs sm:text-xs font-semibold text-amber-700 tabular-nums">
              +{regionalStats.gapPct.toFixed(1)}%
            </span>
          </div>
          <div className="mt-1 text-xs sm:text-xs text-slate-600 truncate">
            {regionalStats.cheapest.city} → {regionalStats.costliest.city}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4">
          <div className="text-xs sm:text-xs font-medium text-slate-500 truncate">
            Promedio nacional
          </div>
          <div className="mt-1 sm:mt-1.5 flex flex-wrap items-baseline justify-between gap-1">
            <span className="font-mono text-lg sm:text-xl font-bold text-slate-900 tabular-nums">
              {formatCurrency(regionalStats.nationalAvg)}
            </span>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {unitSuffix}
            </span>
          </div>
          <div className="mt-1 text-xs sm:text-xs text-slate-600 truncate">
            Origen:{' '}
            {selectedProduct.characteristics.originRegions.slice(0, 2).join(' · ')}
          </div>
        </div>
      </section>

      {/* Main Comparison Chart + Logistics Corridor Calculator */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: 6-City Price Comparison Chart */}
        <div
          className={`xl:col-span-7 min-w-0 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between ${theme.sectionBorderClass}`}
        >
          <div className="min-w-0">
            <div className={`flex flex-wrap items-start justify-between gap-3 ${citiesMin ? '' : 'pb-4 border-b border-slate-100'}`}>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {selectedProduct.name} ({selectedProduct.variety})
                  </h3>
                  <button
                    type="button"
                    onClick={() => onInspectProduct(selectedProduct)}
                    className={`inline-flex items-center gap-1 text-xs font-medium cursor-pointer ${theme.textHoverClass}`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {isConsumer ? 'Ver guía' : 'Ficha técnica'}
                  </button>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isConsumer
                    ? `Precio promedio al hogar ${unitSuffix} · De menor a mayor`
                    : `Precio ${effectiveChannel === 'mayorista' ? 'mayorista' : 'consumidor final'} ${unitSuffix} · Ordenado de menor a mayor cotización`}
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <div className="text-right">
                  {!isConsumer && (
                    <div className="text-xs text-slate-500">
                      Empaque ref.: {selectedProduct.wholesaleMinUnit}
                    </div>
                  )}
                  <div className="font-mono text-xs font-semibold text-slate-800 tabular-nums">
                    Prom. nacional: {formatCurrency(regionalStats.nationalAvg)}
                  </div>
                </div>
                <MinimizeWindowButton
                  minimized={citiesMin}
                  onToggle={toggleCitiesMin}
                  title="Comparativa de ciudades"
                />
              </div>
            </div>

            {!citiesMin && (
            <div className="mt-4 divide-y divide-slate-100">
              {regionalStats.sorted.map((reg, index) => {
                const barWidthPct = Math.max(
                  14,
                  Math.min(
                    100,
                    ((reg.displayPrice - minBarFloor) / barRange) * 100
                  )
                );
                const vsAvgPct =
                  regionalStats.nationalAvgPerKg > 0
                    ? ((reg.perKgPrice - regionalStats.nationalAvgPerKg) /
                        regionalStats.nationalAvgPerKg) *
                      100
                    : 0;
                const isCheapest = index === 0;
                const isCostliest = index === regionalStats.sorted.length - 1;
                const barColor = isCheapest
                  ? 'bg-emerald-600'
                  : isCostliest
                    ? 'bg-rose-600'
                    : vsAvgPct <= 0
                      ? 'bg-emerald-500/80'
                      : 'bg-slate-600';

                const packWholesale =
                  Math.round(
                    (reg.wholesalePrice * selectedProduct.wholesalePackKg) / 10
                  ) * 10;

                return (
                  <div key={reg.regionId} className="py-3.5 first:pt-1 last:pb-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1.5">
                      <div className="min-w-0">
                        <span className="text-sm font-semibold text-slate-900">
                          {reg.city}
                        </span>
                        <span className="text-slate-300 mx-1.5">·</span>
                        <span className="text-xs font-medium text-slate-700">
                          {reg.marketName}
                        </span>
                        <span className="text-slate-300 mx-1.5">·</span>
                        <span className="text-xs text-slate-500">
                          {reg.department}
                        </span>
                        {reg.isOriginHub && (
                          <>
                            <span className="text-slate-300 mx-1.5">·</span>
                            <span className="text-xs font-semibold text-emerald-700">
                              Zona productora
                            </span>
                          </>
                        )}
                      </div>

                      <div className="flex items-baseline gap-3 shrink-0">
                        <span
                          className={`font-mono text-xs font-medium tabular-nums ${
                            vsAvgPct < -0.2
                              ? 'text-emerald-700'
                              : vsAvgPct > 0.2
                                ? 'text-rose-700'
                                : 'text-slate-500'
                          }`}
                        >
                          {formatPct(vsAvgPct)} vs prom.
                        </span>
                        <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                          {formatCurrency(reg.displayPrice)}
                        </span>
                      </div>
                    </div>

                    {/* Horizontal Bar with National Average Guide */}
                    <div className="relative h-3 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                        style={{ width: `${barWidthPct}%` }}
                      />
                      <div
                        className="absolute inset-y-0 w-0.5 bg-slate-900/50"
                        style={{ left: `${avgMarkerPct}%` }}
                        title={`Promedio nacional: ${formatCurrency(regionalStats.nationalAvg)}`}
                      />
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <div>
                        {isConsumer ? 'Disponibilidad: ' : 'Oferta en plaza: '}
                        <span
                          className={`font-medium ${
                            reg.supplyLevel === 'Alta'
                              ? 'text-emerald-700'
                              : reg.supplyLevel === 'Baja'
                                ? 'text-rose-700'
                                : 'text-slate-700'
                          }`}
                        >
                          {reg.supplyLevel}
                        </span>
                        {!isConsumer && (
                          <>
                            <span className="mx-1.5 text-slate-300">·</span>
                            <span>
                              Mayorista: {formatCurrency(reg.wholesalePrice)}/kg
                            </span>
                            <span className="mx-1.5 text-slate-300">·</span>
                            <span>
                              Consumidor: {formatCurrency(reg.retailPrice)}/kg
                            </span>
                          </>
                        )}
                      </div>
                      {!isConsumer && (
                        <div className="font-mono tabular-nums text-slate-600">
                          {selectedProduct.wholesaleMinUnit}:{' '}
                          <span className="font-semibold text-slate-800">
                            {formatCurrency(packWholesale)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            )}
          </div>

          {!citiesMin && (
          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>
              {isConsumer
                ? 'La línea vertical indica el promedio entre las 6 ciudades.'
                : 'La línea vertical indica el promedio nacional de las 6 centrales.'}
            </span>
            <span className="font-mono tabular-nums">
              1 libra colombiana = 500 g
            </span>
          </div>
          )}
        </div>

        {/* Right Side Panel: Adapted by Sector */}
        {isConsumer ? (
          <div
            className={`xl:col-span-5 min-w-0 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between ${theme.sectionBorderClass}`}
          >
            <div className="space-y-4 min-w-0">
              <div className={`${sideMin ? '' : 'pb-3 border-b border-slate-100'} flex items-start justify-between gap-2`}>
                <div>
                  <div
                    className={`flex items-center gap-2 text-xs font-medium ${theme.textClass}`}
                  >
                    <MapPin className="w-4 h-4 shrink-0" />
                    <span>Referencia para tu mercado semanal</span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 mt-1">
                    ¿Cómo está {currentCityEntry.city} frente a otras ciudades?
                  </h3>
                  {!sideMin && (
                    <p className="text-xs text-slate-500 mt-0.5">
                      Estimado de gasto doméstico según el precio vigente en tiendas y fruvers de tu ciudad.
                    </p>
                  )}
                </div>
                <MinimizeWindowButton
                  minimized={sideMin}
                  onToggle={toggleSideMin}
                  title="Referencia semanal"
                />
              </div>

              {!sideMin && (
              <div className="divide-y divide-slate-100 border-t border-b border-slate-100 text-xs">
                <div className="py-3 flex items-center justify-between gap-2">
                  <span className="text-slate-600">Tu ciudad ({currentCityEntry.city})</span>
                  <span className={`font-mono font-bold tabular-nums ${theme.textClass}`}>
                    {formatCurrency(pricePerPound(currentCityEntry.retailPrice))} / lb
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-2">
                  <span className="text-slate-600">Compra de 5 libras (2,5 kg)</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(pricePerPound(currentCityEntry.retailPrice) * 5)}
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-2">
                  <span className="text-slate-600">Compra de 10 libras (5 kg)</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(pricePerPound(currentCityEntry.retailPrice) * 10)}
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-2">
                  <span className="text-slate-600">
                    Ciudad más económica ({regionalStats.cheapest.city})
                  </span>
                  <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                    {formatCurrency(pricePerPound(regionalStats.cheapest.retailPrice))} / lb
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-2">
                  <span className="text-slate-600">
                    Diferencia vs ciudad más económica
                  </span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    +{formatCurrency(
                      Math.max(
                        0,
                        pricePerPound(currentCityEntry.retailPrice) -
                          pricePerPound(regionalStats.cheapest.retailPrice)
                      )
                    )}{' '}
                    / lb
                  </span>
                </div>
              </div>
              )}
            </div>

            {!sideMin && (
            <div className="mt-4 pt-3 text-xs text-slate-600 leading-relaxed">
              {currentCityEntry.isOriginHub ? (
                <span>
                  <strong className={theme.textClass}>Ventaja regional:</strong>{' '}
                  {currentCityEntry.city} está cerca de las zonas productoras de{' '}
                  {selectedProduct.name}, lo que suele mantener precios más frescos y bajos.
                </span>
              ) : (
                <span>
                  Los alimentos traídos de otras regiones incluyen transporte hasta tu ciudad; comprar en meses de{' '}
                  <strong className="text-slate-800">cosecha activa</strong> ayuda a cuidar tu presupuesto.
                </span>
              )}
            </div>
            )}
          </div>
        ) : isTendero ? (
          <div
            className={`xl:col-span-5 min-w-0 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between ${theme.sectionBorderClass}`}
          >
            <div className="space-y-4 min-w-0">
              <div className={`${sideMin ? '' : 'pb-3 border-b border-slate-100'} flex items-start justify-between gap-2`}>
                <div>
                  <div
                    className={`flex items-center gap-2 text-xs font-medium ${theme.textClass}`}
                  >
                    <Scale className="w-4 h-4 shrink-0" />
                    <span>Rentabilidad local para tienda o fruver</span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 mt-1">
                    Margen comercial en {currentCityEntry.city} ({currentCityEntry.marketName})
                  </h3>
                  {!sideMin && (
                    <p className="text-xs text-slate-500 mt-0.5">
                      Compara tu costo de surtido en central contra el precio de venta al detal en tu ciudad.
                    </p>
                  )}
                </div>
                <MinimizeWindowButton
                  minimized={sideMin}
                  onToggle={toggleSideMin}
                  title="Rentabilidad local"
                />
              </div>

              {!sideMin && (
              <div className="divide-y divide-slate-100 border-t border-b border-slate-100 text-xs">
                <div className="py-3 flex items-center justify-between gap-2">
                  <span className="text-slate-600">Compra en central (/kg)</span>
                  <span className={`font-mono font-semibold tabular-nums ${theme.textClass}`}>
                    {formatCurrency(currentCityEntry.wholesalePrice)} / kg
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-2">
                  <span className="text-slate-600">
                    Costo por empaque ({selectedProduct.wholesaleMinUnit})
                  </span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(
                      currentCityEntry.wholesalePrice * selectedProduct.wholesalePackKg
                    )}
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-2">
                  <span className="text-slate-600">Venta sugerida (/lb 500 g)</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(pricePerPound(currentCityEntry.retailPrice))} / lb
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-2">
                  <span className="text-slate-600">Margen bruto en tu ciudad</span>
                  <span className={`font-mono font-bold tabular-nums ${theme.textClass}`}>
                    +{formatCurrency(
                      pricePerPound(currentCityEntry.retailPrice) -
                        pricePerPound(currentCityEntry.wholesalePrice)
                    )}
                    /lb (+
                    {formatSpreadPct(
                      currentCityEntry.wholesalePrice,
                      currentCityEntry.retailPrice
                    ).toFixed(0)}
                    %)
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-2">
                  <span className="text-slate-600">
                    Plaza de origen más económica ({regionalStats.cheapest.city})
                  </span>
                  <span className="font-mono font-medium text-slate-800 tabular-nums">
                    {formatCurrency(regionalStats.cheapest.wholesalePrice)} / kg
                  </span>
                </div>
              </div>
              )}
            </div>

            {!sideMin && (
            <div className="mt-4 pt-3 text-xs text-slate-600 leading-relaxed">
              <span>
                Oferta actual en {currentCityEntry.marketName}:{' '}
                <strong className="text-slate-900">{currentCityEntry.supplyLevel}</strong>.
                Cambia la ciudad arriba para revisar los márgenes sugeridos en otra plaza.
              </span>
            </div>
            )}
          </div>
        ) : (
          /* Mayorista: Origin -> Destination Arbitrage & Freight Calculator */
          <div
            className={`xl:col-span-5 min-w-0 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between ${theme.sectionBorderClass}`}
          >
            <div className="space-y-4 min-w-0">
              <div className={`${sideMin ? '' : 'pb-3 border-b border-slate-100'} flex items-start justify-between gap-2`}>
                <div>
                  <div
                    className={`flex items-center gap-2 text-xs font-medium ${theme.textClass}`}
                  >
                    <Truck className="w-4 h-4 shrink-0" />
                    <span>Simulador de corredor nacional</span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 mt-1">
                    ¿Conviene comprar en otra ciudad? (Origen → Destino)
                  </h3>
                  {!sideMin && (
                    <p className="text-xs text-slate-500 mt-0.5">
                      Evalúa si la diferencia de precio entre dos regiones cubre el flete terrestre estimado por tonelada/kilo.
                    </p>
                  )}
                </div>
                <MinimizeWindowButton
                  minimized={sideMin}
                  onToggle={toggleSideMin}
                  title="Calculadora logística"
                />
              </div>

              {!sideMin && (
              <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="min-w-0">
                  <label
                    htmlFor="corridor-origin"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    Plaza de compra (Origen)
                  </label>
                  <select
                    id="corridor-origin"
                    value={originRegionId}
                    onChange={(e) =>
                      setOriginRegionId(e.target.value as ColombiaRegionId)
                    }
                    className={`w-full min-w-0 max-w-full h-9 px-2.5 text-xs font-medium text-slate-900 bg-white border border-slate-200 rounded-lg ${theme.borderFocusClass}`}
                  >
                    {regionalStats.sorted.map((r) => (
                      <option key={r.regionId} value={r.regionId}>
                        {r.city} ({formatCurrency(r.perKgPrice)}/kg)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="corridor-dest"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    Plaza de venta (Destino)
                  </label>
                  <select
                    id="corridor-dest"
                    value={destRegionId}
                    onChange={(e) =>
                      setDestRegionId(e.target.value as ColombiaRegionId)
                    }
                    className={`w-full min-w-0 max-w-full h-9 px-2.5 text-xs font-medium text-slate-900 bg-white border border-slate-200 rounded-lg ${theme.borderFocusClass}`}
                  >
                    {regionalStats.sorted.map((r) => (
                      <option key={r.regionId} value={r.regionId}>
                        {r.city} ({formatCurrency(r.perKgPrice)}/kg)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {corridorAnalysis && (
                <div className="divide-y divide-slate-100 border-t border-b border-slate-100">
                  <div className="py-3 flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-600 inline-flex items-center gap-1.5">
                      <span>{corridorAnalysis.originEntry.city}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      <span>{corridorAnalysis.destEntry.city}</span>
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {corridorAnalysis.freight.distanceKm} km viales
                    </span>
                  </div>

                  <div className="py-3 flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-600">
                      Precio en origen ({corridorAnalysis.originEntry.marketName})
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(corridorAnalysis.originEntry.perKgPrice)} / kg
                    </span>
                  </div>

                  <div className="py-3 flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-600">
                      Precio en destino ({corridorAnalysis.destEntry.marketName})
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(corridorAnalysis.destEntry.perKgPrice)} / kg
                    </span>
                  </div>

                  <div className="py-3 flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-600">
                      Diferencia entre plazas
                    </span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        corridorAnalysis.grossGapPerKg >= 0
                          ? 'text-emerald-700'
                          : 'text-rose-700'
                      }`}
                    >
                      {corridorAnalysis.grossGapPerKg >= 0 ? '+' : ''}
                      {formatCurrency(corridorAnalysis.grossGapPerKg)} / kg (
                      {formatPct(corridorAnalysis.grossGapPct)})
                    </span>
                  </div>

                  <div className="py-3 flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-600">
                      Flete estimado{' '}
                      {corridorAnalysis.freight.coldChain
                        ? '(cadena de frío)'
                        : '(carga seca/mixta)'}
                    </span>
                    <span className="font-mono font-medium text-slate-800 tabular-nums">
                      -{formatCurrency(corridorAnalysis.freight.perKg)} / kg
                    </span>
                  </div>

                  <div className="py-3.5 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-slate-900">
                        Margen neto estimado tras flete
                      </div>
                      <div className="text-xs text-slate-500">
                        Equivale a{' '}
                        <span className="font-mono font-semibold text-slate-700 tabular-nums">
                          {corridorAnalysis.netSpreadPack >= 0 ? '+' : ''}
                          {formatCurrency(corridorAnalysis.netSpreadPack)}
                        </span>{' '}
                        por {selectedProduct.wholesaleMinUnit}
                      </div>
                    </div>
                    <div
                      className={`font-mono text-base font-bold tabular-nums ${
                        corridorAnalysis.netSpreadPerKg > 0
                          ? 'text-emerald-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {corridorAnalysis.netSpreadPerKg >= 0 ? '+' : ''}
                      {formatCurrency(corridorAnalysis.netSpreadPerKg)} / kg
                    </div>
                  </div>
                </div>
              )}
              </>
              )}
            </div>

            {!sideMin && corridorAnalysis && (
              <div className="mt-4 pt-3 text-xs text-slate-600 leading-relaxed">
                {corridorAnalysis.originEntry.regionId ===
                corridorAnalysis.destEntry.regionId ? (
                  <span>
                    Selecciona dos ciudades distintas para calcular el diferencial logístico entre centrales.
                  </span>
                ) : corridorAnalysis.netSpreadPerKg > 150 ? (
                  <span>
                    <strong className="text-emerald-700">
                      Ganancia a favor:
                    </strong>{' '}
                    el diferencial supera el flete estimado; conviene acopiar en{' '}
                    {corridorAnalysis.originEntry.city} o negociar despacho directo desde origen.
                  </span>
                ) : corridorAnalysis.grossGapPerKg > 0 ? (
                  <span>
                    <strong className="text-amber-700">
                      Lo que se lleva el flete:
                    </strong>{' '}
                    la diferencia de precio responde principalmente al costo de transporte entre regiones.
                  </span>
                ) : (
                  <span>
                    <strong className="text-rose-700">
                      Corredor invertido:
                    </strong>{' '}
                    la plaza de destino cotiza igual o por debajo del origen seleccionado en este canal.
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Cross-Product Ranking Table / Mobile Cards */}
      <section
        className={`bg-white border border-slate-200 rounded-xl overflow-hidden ${theme.sectionBorderClass}`}
      >
        <div className={`p-4 sm:p-5 ${rankingMin ? '' : 'border-b border-slate-200'} flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4`}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <div
                className={`flex items-center gap-2 text-xs font-medium ${theme.textClass}`}
              >
                <Scale className="w-4 h-4 shrink-0" />
                <span>Radar nacional de disparidad ({rankingRows.length} productos)</span>
              </div>
              <h3 className="text-sm font-semibold text-slate-900 mt-0.5">
                Productos con mayor diferencia de precio entre ciudades
              </h3>
            </div>
            <div className="lg:hidden shrink-0">
              <MinimizeWindowButton
                minimized={rankingMin}
                onToggle={toggleRankingMin}
                title="Radar de disparidad"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            {!rankingMin && (
              <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 flex-1 min-w-0 w-full">
                <select
                  aria-label="Filtrar por categoría"
                  value={categoryFilter}
                  onChange={(e) =>
                    setCategoryFilter(e.target.value as 'Todas' | ProductCategory)
                  }
                  className={`w-full sm:w-auto min-w-0 max-w-full min-h-[40px] px-3 text-xs font-medium text-slate-900 bg-white border border-slate-200 rounded-lg ${theme.borderFocusClass}`}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat === 'Todas' ? 'Todas las categorías' : cat}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Ordenar diferencias"
                  value={rankingSort}
                  onChange={(e) => setRankingSort(e.target.value as RankingSort)}
                  className={`w-full sm:w-auto min-w-0 max-w-full min-h-[40px] px-3 text-xs font-medium text-slate-900 bg-white border border-slate-200 rounded-lg ${theme.borderFocusClass}`}
                >
                  <option value="pct_desc">Mayor diferencia (%)</option>
                  <option value="cop_desc">Mayor diferencia ($)</option>
                  <option value="origin_asc">Menor precio en origen</option>
                </select>
              </div>
            )}
            <div className="hidden lg:block shrink-0">
              <MinimizeWindowButton
                minimized={rankingMin}
                onToggle={toggleRankingMin}
                title="Radar de disparidad"
              />
            </div>
          </div>
        </div>

        {!rankingMin && (
          <>
        {/* Mobile Ranking Cards */}
        <div className="md:hidden divide-y divide-slate-100 max-h-[460px] overflow-y-auto">
          {rankingRows.map((row) => {
            const isSelected = row.product.id === selectedProduct.id;
            return (
              <div
                key={row.product.id}
                className={`p-3.5 space-y-2.5 ${
                  isSelected ? theme.rowSelectedClass : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onInspectProduct(row.product)}
                    className="text-left min-w-0 cursor-pointer"
                  >
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {row.product.name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {row.product.category} · Prom. {formatCurrency(row.avgScaled)}
                    </div>
                  </button>
                  <div className="text-right shrink-0">
                    <div
                      className={`font-mono text-sm font-bold tabular-nums ${
                        row.gapPct >= 20
                          ? 'text-rose-700'
                          : row.gapPct >= 14
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                      }`}
                    >
                      +{row.gapPct.toFixed(1)}%
                    </div>
                    <div className="font-mono text-xs text-slate-600 tabular-nums">
                      +{formatCurrency(row.gapCop)}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                  <div>
                    <div className="text-xs text-slate-500">Más barata</div>
                    <div className="font-mono font-semibold text-emerald-700 tabular-nums">
                      {formatCurrency(row.low.scaled)}
                    </div>
                    <div className="text-xs text-slate-600 truncate">
                      {row.low.city} · {row.low.marketName}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Más cara</div>
                    <div className="font-mono font-semibold text-rose-700 tabular-nums">
                      {formatCurrency(row.high.scaled)}
                    </div>
                    <div className="text-xs text-slate-600 truncate">
                      {row.high.city} · {row.high.marketName}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectProduct(row.product.id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                      isSelected
                        ? theme.primaryBtnClass
                        : 'text-slate-800 border border-slate-200 bg-white'
                    }`}
                  >
                    <TrendingUp className="w-3.5 h-3.5" />
                    {isSelected ? 'En análisis' : 'Analizar regiones'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectProduct(row.product)}
                    className="min-h-[38px] px-3 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
                  >
                    Ficha
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Ranking Table */}
        <div className="hidden md:block overflow-x-auto max-h-[520px] overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Producto</th>
                <th className="py-3 px-4">Plaza más barata</th>
                <th className="py-3 px-4">Plaza más cara</th>
                <th className="py-3 px-4 text-right">Prom. nacional</th>
                <th className="py-3 px-4 text-right">Diferencia ($)</th>
                <th className="py-3 px-4 text-right">Diferencia (%)</th>
                <th className="py-3 px-4 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {rankingRows.map((row) => {
                const isSelected = row.product.id === selectedProduct.id;
                return (
                  <tr
                    key={row.product.id}
                    className={`transition-colors ${
                      isSelected ? theme.rowSelectedClass : 'hover:bg-slate-50/70'
                    }`}
                  >
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => onInspectProduct(row.product)}
                        className="text-left group cursor-pointer"
                      >
                        <div
                          className={`font-semibold ${
                            isSelected ? theme.textClass : 'text-slate-900'
                          }`}
                        >
                          {row.product.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {isConsumer
                            ? row.product.category
                            : `${row.product.category} · ${row.product.wholesaleMinUnit}`}
                        </div>
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono font-semibold text-emerald-700 tabular-nums">
                        {formatCurrency(row.low.scaled)}
                      </div>
                      <div className="text-xs text-slate-600">
                        {isConsumer ? row.low.city : `${row.low.city} · ${row.low.marketName}`}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono font-semibold text-rose-700 tabular-nums">
                        {formatCurrency(row.high.scaled)}
                      </div>
                      <div className="text-xs text-slate-600">
                        {isConsumer ? row.high.city : `${row.high.city} · ${row.high.marketName}`}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-medium text-slate-800 tabular-nums">
                      {formatCurrency(row.avgScaled)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      +{formatCurrency(row.gapCop)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          row.gapPct >= 20
                            ? 'text-rose-700'
                            : row.gapPct >= 14
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                        }`}
                      >
                        +{row.gapPct.toFixed(1)}%
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectProduct(row.product.id);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isSelected
                            ? theme.primaryBtnClass
                            : 'text-slate-700 hover:bg-slate-100 border border-slate-200'
                        }`}
                      >
                        <TrendingUp className="w-3.5 h-3.5" />
                        {isSelected ? 'En foco' : 'Analizar'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
          </>
        )}
      </section>
    </div>
  );
}
