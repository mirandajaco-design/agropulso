import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  ShoppingBasket,
  Sliders,
  Sprout,
} from 'lucide-react';
import type {
  AgriculturalProduct,
  ConsumerListItem,
  FreshnessNotificationPrefs,
  MarketAlertEvent,
  MarketSector,
} from '../types/market.ts';
import { formatCurrency } from '../utils/formatters.ts';
import {
  computeDaysBetween,
  computeItemUnitPrice,
  evaluateDateSeasonality,
  getTodayIsoDate,
  parseShelfLifeInfo,
} from '../utils/freshness.ts';
import { ConsumerMarketListSection } from './ConsumerMarketListSection.tsx';
import { FreshnessSettingsScreen } from './FreshnessSettingsScreen.tsx';

interface MarketListViewProps {
  sector: MarketSector;
  products: AgriculturalProduct[];
  marketList: ConsumerListItem[];
  plannedDate: string;
  onPlannedDateChange: (date: string) => void;
  freshnessPrefs: FreshnessNotificationPrefs;
  onUpdateFreshnessPrefs: (next: FreshnessNotificationPrefs) => void;
  onToggleListItem: (productId: string) => void;
  onUpdateListItem: (
    productId: string,
    patch: Partial<ConsumerListItem>
  ) => void;
  onAddSeasonalBasket: (productIds: string[]) => void;
  onClearList: () => void;
  onInspectProduct: (product: AgriculturalProduct) => void;
  freshnessAlerts: MarketAlertEvent[];
  onOpenDashboard: () => void;
}

export function MarketListView({
  sector,
  products,
  marketList,
  plannedDate,
  onPlannedDateChange,
  freshnessPrefs,
  onUpdateFreshnessPrefs,
  onToggleListItem,
  onUpdateListItem,
  onAddSeasonalBasket,
  onClearList,
  onInspectProduct,
  freshnessAlerts,
  onOpenDashboard,
}: MarketListViewProps) {
  const [showFreshnessSettings, setShowFreshnessSettings] = useState(false);
  const todayIso = getTodayIsoDate();

  const stats = useMemo(() => {
    const productMap = new Map(products.map((p) => [p.id, p]));
    let selectedCount = 0;
    let totalCop = 0;
    let inSeasonSelected = 0;
    let pantryCount = 0;
    let warningCount = 0;

    for (const item of marketList) {
      const product = productMap.get(item.productId);
      if (!product) continue;

      if (item.selected) {
        selectedCount += 1;
        totalCop += computeItemUnitPrice(product, item.unit) * item.quantity;
        const seasonEval = evaluateDateSeasonality(product, plannedDate);
        if (seasonEval.isRecommendedForDate) {
          inSeasonSelected += 1;
        }
      }

      if (item.purchasedAt && !item.consumed) {
        pantryCount += 1;
        const shelfInfo = parseShelfLifeInfo(
          product.characteristics.shelfLife,
          product.category,
          freshnessPrefs.daysBeforeExpiry
        );
        const skippedDry =
          freshnessPrefs.skipLongShelfLife && shelfInfo.optimalDays > 90;
        const elapsed = computeDaysBetween(item.purchasedAt, todayIso);
        if (!skippedDry && elapsed >= shelfInfo.warnAtDays) {
          warningCount += 1;
        }
      }
    }

    return {
      selectedCount,
      totalCop,
      inSeasonSelected,
      pantryCount,
      warningCount,
    };
  }, [
    products,
    marketList,
    plannedDate,
    todayIso,
    freshnessPrefs.daysBeforeExpiry,
    freshnessPrefs.skipLongShelfLife,
  ]);

  if (showFreshnessSettings) {
    return (
      <FreshnessSettingsScreen
        sector={sector}
        products={products}
        prefs={freshnessPrefs}
        onSavePrefs={onUpdateFreshnessPrefs}
        onBack={() => setShowFreshnessSettings(false)}
        backLabel="Volver a Lista de Mercado"
      />
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Dedicated Module Top Bar: Freshness Preferences & Quick Navigation */}
      <section className="flex flex-wrap items-center justify-between gap-2.5 bg-white border border-slate-200 rounded-xl px-4 py-3 border-l-4 border-l-emerald-600">
        <div className="flex items-center gap-2 text-xs text-slate-600 min-w-0">
          <span
            className="w-2 h-2 rounded-full shrink-0 bg-emerald-600"
            aria-hidden="true"
          />
          <span className="truncate">
            Alertas de frescura:{' '}
            <strong className="text-slate-900">
              {freshnessPrefs.daysBeforeExpiry !== null
                ? `${freshnessPrefs.daysBeforeExpiry} ${
                    freshnessPrefs.daysBeforeExpiry === 1 ? 'día' : 'días'
                  } antes de caducar`
                : 'Automático (~30% antes)'}
            </strong>
            {freshnessPrefs.notifyEmail && freshnessPrefs.email
              ? ` · Correo: ${freshnessPrefs.email}`
              : ''}
            <span className="hidden sm:inline text-slate-400">
              {' '}
              · Precios de referencia al hogar (lb · kg · unidad)
            </span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto sm:shrink-0">
          <button
            type="button"
            onClick={onOpenDashboard}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Ver Tablero de Precios
          </button>
          <button
            type="button"
            onClick={() => setShowFreshnessSettings(true)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5" />
            Configurar frescura
          </button>
        </div>
      </section>

      {/* Dedicated KPI Strip for Market List & Pantry */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 border-l-4 border-l-emerald-600">
          <div className="flex items-center justify-between gap-1 text-xs sm:text-xs text-slate-500">
            <span className="truncate">Total estimado en lista</span>
            <ShoppingBasket className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
          </div>
          <div className="mt-1 font-mono text-lg sm:text-2xl font-bold text-emerald-700 tabular-nums truncate">
            {formatCurrency(stats.totalCop)}
          </div>
          <div className="text-xs text-slate-500 mt-0.5 truncate">
            {stats.selectedCount}{' '}
            {stats.selectedCount === 1 ? 'alimento marcado' : 'alimentos marcados'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-1 text-xs sm:text-xs text-slate-500">
            <span className="truncate">En temporada para tu fecha</span>
            <Sprout className="w-3.5 h-3.5 text-lime-700 shrink-0" />
          </div>
          <div className="mt-1 font-mono text-lg sm:text-2xl font-bold text-slate-900 tabular-nums">
            {stats.inSeasonSelected}
            <span className="text-xs sm:text-sm font-normal text-slate-500">
              /{stats.selectedCount}
            </span>
          </div>
          <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1 truncate">
            <CalendarDays className="w-3 h-3 shrink-0" />
            <span className="font-mono">{plannedDate}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4">
          <div className="text-xs sm:text-xs text-slate-500 truncate">
            Comprados en despensa
          </div>
          <div className="mt-1 font-mono text-lg sm:text-2xl font-bold text-slate-900 tabular-nums">
            {stats.pantryCount}
          </div>
          <div className="text-xs text-slate-500 mt-0.5 truncate">
            Con seguimiento de frescura
          </div>
        </div>

        <div
          className={`border rounded-xl p-3.5 sm:p-4 ${
            stats.warningCount > 0
              ? 'bg-amber-50/70 border-amber-300'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between gap-1 text-xs sm:text-xs text-slate-600">
            <span className="truncate">Por consumir pronto</span>
            <Clock
              className={`w-3.5 h-3.5 shrink-0 ${
                stats.warningCount > 0 ? 'text-amber-700' : 'text-slate-400'
              }`}
            />
          </div>
          <div
            className={`mt-1 font-mono text-lg sm:text-2xl font-bold tabular-nums ${
              stats.warningCount > 0 ? 'text-amber-800' : 'text-slate-900'
            }`}
          >
            {stats.warningCount}
          </div>
          <div className="text-xs text-slate-600 mt-0.5 truncate">
            {stats.warningCount > 0
              ? 'Revisa abajo antes de que maduren'
              : 'Sin vencimientos próximos'}
          </div>
        </div>
      </section>

      {/* Main Shopping List, Seasonality Evaluator, Pantry & Integrated Recipes */}
      <ConsumerMarketListSection
        products={products}
        marketList={marketList}
        plannedDate={plannedDate}
        onPlannedDateChange={onPlannedDateChange}
        freshnessPrefs={freshnessPrefs}
        onUpdateFreshnessPrefs={onUpdateFreshnessPrefs}
        onToggleSelect={onToggleListItem}
        onUpdateItem={onUpdateListItem}
        onAddSeasonalBasket={onAddSeasonalBasket}
        onClearList={onClearList}
        onInspectProduct={onInspectProduct}
        freshnessAlerts={freshnessAlerts}
        onOpenSettings={() => setShowFreshnessSettings(true)}
      />
    </div>
  );
}
