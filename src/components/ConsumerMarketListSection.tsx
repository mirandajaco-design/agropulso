import { useMemo, useState } from 'react';
import {
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  Mail,
  Minus,
  Plus,
  ShoppingBasket,
  Sliders,
  Sparkles,
  Trash2,
  Utensils,
} from 'lucide-react';
import type {
  AgriculturalProduct,
  ConsumerListItem,
  ConsumerListUnit,
  FreshnessNotificationPrefs,
  MarketAlertEvent,
} from '../types/market.ts';
import { formatCurrency, lineaTiendas } from '../utils/formatters.ts';
import { SECTOR_THEME } from '../utils/sectorTheme.ts';
import {
  computeDaysBetween,
  computeItemUnitPrice,
  evaluateDateSeasonality,
  getTodayIsoDate,
  parseShelfLifeInfo,
} from '../utils/freshness.ts';
import { getHealthyRecipesForProduct } from '../data/healthyRecipes.ts';
import { ProduceVisual } from './ProduceVisual.tsx';
import {
  MinimizeWindowButton,
  useWindowMinimized,
} from './WindowControls.tsx';

interface ConsumerMarketListSectionProps {
  products: AgriculturalProduct[];
  marketList: ConsumerListItem[];
  plannedDate: string;
  onPlannedDateChange: (date: string) => void;
  freshnessPrefs: FreshnessNotificationPrefs;
  onUpdateFreshnessPrefs: (next: FreshnessNotificationPrefs) => void;
  onToggleSelect: (productId: string) => void;
  onUpdateItem: (
    productId: string,
    patch: Partial<ConsumerListItem>
  ) => void;
  onAddSeasonalBasket: (productIds: string[]) => void;
  onClearList: () => void;
  onInspectProduct: (product: AgriculturalProduct) => void;
  freshnessAlerts: MarketAlertEvent[];
  onOpenSettings?: () => void;
}

type ListFilterTab =
  | 'selected'
  | 'in_season'
  | 'arriving'
  | 'all'
  | 'pantry';

export function ConsumerMarketListSection({
  products,
  marketList,
  plannedDate,
  onPlannedDateChange,
  freshnessPrefs,
  onUpdateFreshnessPrefs,
  onToggleSelect,
  onUpdateItem,
  onAddSeasonalBasket,
  onClearList,
  onInspectProduct,
  freshnessAlerts,
  onOpenSettings,
}: ConsumerMarketListSectionProps) {
  const theme = SECTOR_THEME.consumidor;
  const todayIso = getTodayIsoDate();
  const [minimized, toggleMinimized] = useWindowMinimized('consumer_market_list');

  const [filterTab, setFilterTab] = useState<ListFilterTab>('all');
  const [tableSearch, setTableSearch] = useState('');
  const [expandedRecipeProductId, setExpandedRecipeProductId] = useState<
    string | null
  >(null);
  const [recipeVariantByProduct, setRecipeVariantByProduct] = useState<
    Record<string, number>
  >({});

  const listMap = useMemo(() => {
    const map = new Map<string, ConsumerListItem>();
    for (const item of marketList) {
      map.set(item.productId, item);
    }
    return map;
  }, [marketList]);

  const enrichedRows = useMemo(() => {
    return products.map((product) => {
      const item: ConsumerListItem = listMap.get(product.id) ?? {
        productId: product.id,
        selected: false,
        quantity: 1,
        unit: 'libra',
        purchasedAt: null,
        consumed: false,
        freshnessAlertSent: false,
        freshnessAlertSentAt: null,
      };
      const seasonEval = evaluateDateSeasonality(product, plannedDate);
      const shelfInfo = parseShelfLifeInfo(
        product.characteristics.shelfLife,
        product.category,
        freshnessPrefs.daysBeforeExpiry
      );
      const unitPrice = computeItemUnitPrice(product, item.unit);
      const lineTotal = item.selected ? unitPrice * item.quantity : 0;
      const daysSincePurchase = item.purchasedAt
        ? computeDaysBetween(item.purchasedAt, todayIso)
        : 0;
      const daysLeft = item.purchasedAt
        ? Math.max(0, shelfInfo.optimalDays - daysSincePurchase)
        : shelfInfo.optimalDays;
      const skippedDry =
        freshnessPrefs.skipLongShelfLife && shelfInfo.optimalDays > 90;
      const isLosingFreshness =
        !skippedDry &&
        Boolean(item.purchasedAt) &&
        !item.consumed &&
        daysSincePurchase >= shelfInfo.warnAtDays;

      return {
        product,
        item,
        seasonEval,
        shelfInfo,
        unitPrice,
        lineTotal,
        daysSincePurchase,
        daysLeft,
        isLosingFreshness,
      };
    });
  }, [
    products,
    listMap,
    plannedDate,
    todayIso,
    freshnessPrefs.daysBeforeExpiry,
    freshnessPrefs.skipLongShelfLife,
  ]);

  const summary = useMemo(() => {
    const selectedRows = enrichedRows.filter((r) => r.item.selected);
    const totalCop = selectedRows.reduce((acc, r) => acc + r.lineTotal, 0);
    const inSeasonSelected = selectedRows.filter(
      (r) => r.seasonEval.isRecommendedForDate
    ).length;
    const arrivingCount = enrichedRows.filter(
      (r) => r.seasonEval.isArrivingForDate
    ).length;
    const inSeasonCount = enrichedRows.filter(
      (r) => r.seasonEval.isRecommendedForDate
    ).length;
    const pantryRows = enrichedRows.filter(
      (r) => Boolean(r.item.purchasedAt) && !r.item.consumed
    );
    const warningRows = pantryRows.filter((r) => r.isLosingFreshness);

    return {
      selectedCount: selectedRows.length,
      totalCop,
      inSeasonSelected,
      arrivingCount,
      inSeasonCount,
      pantryCount: pantryRows.length,
      warningRows,
    };
  }, [enrichedRows]);

  // Cuánto costaría lo marcado en cada supermercado (precios publicados en su web).
  const tiendasResumen = useMemo(() => {
    const sel = enrichedRows.filter((r) => r.item.selected);
    const costo = (r: (typeof sel)[number], tienda: string): number | null => {
      const t = (r.product.tiendas ?? []).find((x) => x.tienda === tienda);
      if (!t) return null;
      const q = r.item.quantity;
      if (t.porKg && r.item.unit !== 'unidad') return t.porKg * (r.item.unit === 'libra' ? 0.5 : 1) * q;
      if (!t.porKg && r.item.unit === 'unidad' && t.unidades) return (t.precio / t.unidades) * q;
      return null;
    };
    const nombres = ['D1', 'Éxito'];
    const porTienda = nombres.map((n) => {
      const items = sel.map((r) => costo(r, n)).filter((x): x is number => x !== null);
      return { tienda: n, total: items.reduce((a, b) => a + b, 0), n: items.length };
    });
    const comunes = sel.filter((r) => nombres.every((n) => costo(r, n) !== null));
    const comparacion = nombres
      .map((n) => ({ tienda: n, total: comunes.reduce((a, r) => a + (costo(r, n) as number), 0) }))
      .sort((a, b) => a.total - b.total);
    return { seleccionados: sel.length, porTienda, comunes: comunes.length, comparacion };
  }, [enrichedRows]);

  const visibleRows = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    return enrichedRows
      .filter((r) => {
        if (filterTab === 'selected' && !r.item.selected) return false;
        if (filterTab === 'in_season' && !r.seasonEval.isRecommendedForDate)
          return false;
        if (filterTab === 'arriving' && !r.seasonEval.isArrivingForDate)
          return false;
        if (filterTab === 'pantry' && (!r.item.purchasedAt || r.item.consumed))
          return false;

        if (
          q &&
          !r.product.name.toLowerCase().includes(q) &&
          !r.product.category.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      // Orden estable: marcar un producto no lo mueve de sitio. Solo cambian
      // el check y el resaltado, así la persona no pierde la fila que está tocando.
      .sort((a, b) => {
        if (
          a.seasonEval.isRecommendedForDate !==
          b.seasonEval.isRecommendedForDate
        ) {
          return a.seasonEval.isRecommendedForDate ? -1 : 1;
        }
        return a.product.name.localeCompare(b.product.name);
      });
  }, [enrichedRows, filterTab, tableSearch]);

  // Económicos en pico: fijos por precio (no cambian al marcar), para que
  // la franja no mueva la tabla cuando la persona agrega uno. Solo pico, porque
  // lo que está en cosecha aún tarda en llegar a los mercados.
  const cheapInHarvest = useMemo(
    () =>
      enrichedRows
        .filter(
          (r) =>
            r.seasonEval.status === 'pico' &&
            r.product.category !== 'Carnes y Pollo'
        )
        .sort((a, b) => a.unitPrice - b.unitPrice),
    [enrichedRows]
  );

  const handleSuggestSeasonal = () => {
    const seasonalTop = enrichedRows
      .filter(
        (r) =>
          r.seasonEval.status === 'pico' &&
          r.product.category !== 'Carnes y Pollo'
      )
      .map((r) => r.product.id);
    onAddSeasonalBasket(seasonalTop);
    setFilterTab('selected');
  };

  const mailtoDigestHref = useMemo(() => {
    if (!freshnessPrefs.email || summary.warningRows.length === 0) return '';
    const subject = encodeURIComponent(
      `AgroPulso · Aviso único de consumo prioritario (${summary.warningRows.length} alimentos)`
    );
    const lines = summary.warningRows.map(
      (r) =>
        `- ${r.product.name}: comprado el ${r.item.purchasedAt} (hace ${r.daysSincePurchase} días; vida fresca estimada ${r.shelfInfo.optimalDays} días). Receta rápida: ${getHealthyRecipesForProduct(r.product.id, r.product.name, r.product.category)[0]?.title ?? 'Consumo fresco'}`
    );
    const body = encodeURIComponent(
      `Hola,\n\nEstos alimentos de tu mercado están empezando a perder sus características óptimas si no se consumen pronto:\n\n${lines.join('\n')}\n\nEste aviso se genera una única vez por producto.\n\n— AgroPulso`
    );
    return `mailto:${freshnessPrefs.email}?subject=${subject}&body=${body}`;
  }, [freshnessPrefs.email, summary.warningRows]);

  const expandedProduct = expandedRecipeProductId
    ? products.find((p) => p.id === expandedRecipeProductId) ?? null
    : null;
  const expandedRecipes = expandedProduct
    ? getHealthyRecipesForProduct(
        expandedProduct.id,
        expandedProduct.name,
        expandedProduct.category
      )
    : [];
  const activeExpandedRecipe =
    expandedProduct && expandedRecipes.length > 0
      ? expandedRecipes[
          (recipeVariantByProduct[expandedProduct.id] ?? 0) %
            expandedRecipes.length
        ]
      : null;

  return (
    <section
      id="consumer-market-list"
      className={`bg-white border border-slate-200 rounded-xl overflow-hidden ${theme.sectionBorderClass}`}
    >
      {/* Top Header & Cost Estimator Summary */}
      <div className={`p-4 sm:p-5 ${minimized ? '' : 'border-b border-slate-200 space-y-4'}`}>
        <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-3.5 min-w-0">
          <div className="space-y-1 max-w-2xl min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2 min-w-0">
              <div
                className={`flex items-center gap-2 text-xs font-medium min-w-0 ${theme.textClass}`}
              >
                <ShoppingBasket className="w-4 h-4 shrink-0" />
                <span className="leading-snug">
                  Planificador de mercado del hogar · Costo y frescura
                </span>
              </div>
              <div className="xl:hidden flex items-center gap-2 shrink-0">
                {minimized && (
                  <span className={`font-mono text-xs font-bold tabular-nums ${theme.textClass}`}>
                    {formatCurrency(summary.totalCop)} ({summary.selectedCount})
                  </span>
                )}
                <MinimizeWindowButton
                  minimized={minimized}
                  onToggle={toggleMinimized}
                  title="Planificador de mercado"
                />
              </div>
            </div>
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
              Arma tu lista de mercado y controla cuándo empieza a perder frescura
            </h2>
            {!minimized && (
              <p className="text-xs text-slate-600 leading-relaxed">
                Selecciona qué comprar según los alimentos en temporada o próximos a llegar para tu fecha de mercado, estima el total en pesos y recibe un aviso único por producto antes de que pierda sus características.
              </p>
            )}
          </div>

          <div className="w-full xl:w-auto flex items-start gap-2.5 min-w-0 xl:shrink-0">
            {minimized ? (
              <div className="hidden xl:flex items-center gap-3">
                <div className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-bold tabular-nums ${theme.softCardClass} ${theme.textClass}`}>
                  Total: {formatCurrency(summary.totalCop)} ({summary.selectedCount} prod.)
                </div>
                <MinimizeWindowButton
                  minimized={minimized}
                  onToggle={toggleMinimized}
                  title="Planificador de mercado"
                />
              </div>
            ) : (
              /* Total Cost Estimator Pill/Card */
              <div
                className={`w-full xl:w-auto min-w-0 border rounded-xl px-3.5 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 ${theme.softCardClass}`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-600">
                    Total estimado ({summary.selectedCount}{' '}
                    {summary.selectedCount === 1 ? 'producto' : 'productos'})
                  </div>
                  <div
                    className={`font-mono text-xl sm:text-2xl font-bold tabular-nums mt-0.5 ${theme.textClass}`}
                  >
                    {formatCurrency(summary.totalCop)}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    {summary.selectedCount > 0
                      ? `${summary.inSeasonSelected} de ${summary.selectedCount} en temporada para esa fecha`
                      : 'Marca productos en la tabla para calcular'}
                  </div>
                  {tiendasResumen.seleccionados > 0 && tiendasResumen.porTienda.some((t) => t.n > 0) && (
                    <div className="mt-2 text-xs text-slate-700 space-y-0.5 border-t border-slate-200 pt-2">
                      <div className="font-medium text-sky-800">En supermercados (precio publicado en su web, 29 nov)</div>
                      {tiendasResumen.porTienda.filter((t) => t.n > 0).map((t) => (
                        <div key={t.tienda} className="font-mono tabular-nums">
                          {t.tienda}: {formatCurrency(t.total)}{' '}
                          <span className="font-sans text-slate-500">({t.n} de {tiendasResumen.seleccionados} productos)</span>
                        </div>
                      ))}
                      {tiendasResumen.comunes > 0 && tiendasResumen.comparacion[0].total < tiendasResumen.comparacion[1].total && (
                        <div className="text-emerald-800">
                          En los {tiendasResumen.comunes} productos que tienen ambos, sale más barato en {tiendasResumen.comparacion[0].tienda}: ahorras{' '}
                          {formatCurrency(tiendasResumen.comparacion[1].total - tiendasResumen.comparacion[0].total)}.
                        </div>
                      )}
                      <div className="text-slate-500">Si te queda más cerca la tienda del barrio, anota su precio en la ficha del producto para compararlo.</div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-1.5 w-full sm:w-auto shrink-0">
                  <button
                    type="button"
                    onClick={handleSuggestSeasonal}
                    className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${theme.primaryBtnClass}`}
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    Sugerir lo más barato del mes
                  </button>
                  {/* Siempre presente: si aparece/desaparece, la tabla de abajo se mueve. */}
                  <button
                    type="button"
                    onClick={onClearList}
                    disabled={summary.selectedCount === 0}
                    aria-hidden={summary.selectedCount === 0}
                    tabIndex={summary.selectedCount === 0 ? -1 : 0}
                    className={`w-full sm:w-auto inline-flex items-center justify-center gap-1 px-3 py-1.5 min-h-[34px] text-xs font-medium text-slate-600 hover:text-rose-700 bg-white border border-slate-200 rounded-lg cursor-pointer disabled:cursor-default ${
                      summary.selectedCount === 0 ? 'invisible' : ''
                    }`}
                  >
                    <Trash2 className="w-3 h-3 shrink-0" />
                    Limpiar selección
                  </button>
                </div>
              </div>
            )}
            {!minimized && (
              <div className="hidden xl:block shrink-0">
                <MinimizeWindowButton
                  minimized={minimized}
                  onToggle={toggleMinimized}
                  title="Planificador de mercado"
                />
              </div>
            )}
          </div>
        </div>

        {!minimized && (
          <>
        {/* Shopping Date & Freshness Alert Preferences Bar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-2 border-t border-slate-100">
          {/* Planned shopping date */}
          <div className="lg:col-span-4 bg-slate-50 border border-slate-200/80 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0">
              <label
                htmlFor="consumer-planned-date"
                className="text-xs font-semibold text-slate-800 flex items-center gap-1.5"
              >
                <CalendarDays className={`w-3.5 h-3.5 shrink-0 ${theme.textClass}`} />
                Fecha del mercado
              </label>
              <p className="text-xs text-slate-500 mt-0.5">
                {summary.inSeasonCount} a precio bajo · {summary.arrivingCount} bajan pronto
              </p>
            </div>
            <input
              id="consumer-planned-date"
              type="date"
              value={plannedDate}
              onChange={(e) => onPlannedDateChange(e.target.value || todayIso)}
              className={`w-full sm:w-auto min-w-0 min-h-[36px] px-2.5 text-xs font-mono font-medium bg-white border border-slate-200 rounded-md text-slate-900 ${theme.borderFocusClass}`}
            />
          </div>

          {/* Notification channels: App + Email (once per product) */}
          <div className="lg:col-span-8 bg-slate-50 border border-slate-200/80 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={freshnessPrefs.notifyApp}
                  onChange={(e) =>
                    onUpdateFreshnessPrefs({
                      ...freshnessPrefs,
                      notifyApp: e.target.checked,
                    })
                  }
                  className="w-4 h-4 rounded accent-sky-700 cursor-pointer"
                />
                <Bell className={`w-3.5 h-3.5 ${theme.textClass}`} />
                Alerta en la app
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={freshnessPrefs.notifyEmail}
                  onChange={(e) =>
                    onUpdateFreshnessPrefs({
                      ...freshnessPrefs,
                      notifyEmail: e.target.checked,
                    })
                  }
                  className="w-4 h-4 rounded accent-sky-700 cursor-pointer"
                />
                <Mail className={`w-3.5 h-3.5 ${theme.textClass}`} />
                Aviso por correo
              </label>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-2 flex-1 min-w-0">
              {freshnessPrefs.notifyEmail ? (
                <input
                  type="email"
                  value={freshnessPrefs.email}
                  onChange={(e) =>
                    onUpdateFreshnessPrefs({
                      ...freshnessPrefs,
                      email: e.target.value,
                    })
                  }
                  placeholder="tucorreo@ejemplo.com"
                  aria-label="Correo electrónico para aviso único de frescura"
                  className={`w-full sm:max-w-[200px] min-h-[36px] px-2.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 ${theme.ringFocusClass}`}
                />
              ) : (
                <span className="text-xs text-slate-500">
                  {freshnessPrefs.daysBeforeExpiry !== null
                    ? `Aviso ${freshnessPrefs.daysBeforeExpiry} ${
                        freshnessPrefs.daysBeforeExpiry === 1 ? 'día' : 'días'
                      } antes`
                    : 'Umbral automático'}
                </span>
              )}
              {onOpenSettings && (
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 min-h-[34px] text-xs font-medium bg-white border border-slate-200 hover:bg-slate-100 rounded-md text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sliders className="w-3 h-3" />
                  Personalizar días
                </button>
              )}
            </div>
          </div>
        </div>

        {/* One-time Freshness Alert Active Digest */}
        {summary.warningRows.length > 0 && (
          <div className="bg-amber-50/75 border border-amber-200 rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 text-xs">
              <div className="font-semibold text-amber-900 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-700 shrink-0" />
                <span>
                  {summary.warningRows.length}{' '}
                  {summary.warningRows.length === 1
                    ? 'alimento comprado empieza a perder sus características'
                    : 'alimentos comprados empiezan a perder sus características'}
                </span>
              </div>
              <p className="text-amber-900/85">
                {summary.warningRows
                  .map(
                    (r) =>
                      `${r.product.name} (${r.daysSincePurchase} d desde compra · aviso único ${
                        r.item.freshnessAlertSent ? 'emitido ✓' : 'pendiente'
                      })`
                  )
                  .join(' · ')}
              </p>
              {freshnessPrefs.notifyEmail && freshnessPrefs.email && (
                <p className="text-xs text-amber-800">
                  Notificación única preparada para <strong>{freshnessPrefs.email}</strong>
                  {freshnessAlerts.some((a) => a.emailRecipient === freshnessPrefs.email)
                    ? ' (registrada en historial).'
                    : '.'}
                </p>
              )}
            </div>

            {freshnessPrefs.notifyEmail && mailtoDigestHref && (
              <a
                href={mailtoDigestHref}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[36px] text-xs font-medium text-amber-900 bg-white border border-amber-300 hover:bg-amber-100/70 rounded-lg whitespace-nowrap shrink-0"
              >
                <Mail className="w-3.5 h-3.5" />
                Enviar aviso por correo
              </a>
            )}
          </div>
        )}

        {/* Consumo responsable: económicos en cosecha */}
        {cheapInHarvest.length > 0 && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 sm:p-4">
            <div className="text-xs font-bold uppercase tracking-wide text-emerald-800">
              Consumo responsable con tu dinero
            </div>
            <p className="text-sm text-slate-700 mt-0.5">
              Estos alimentos están en pico: cuestan menos y tienen mejor frescura para esta fecha. Toca uno para sumarlo a tu lista.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {cheapInHarvest.map((r) => (
                <button
                  key={r.product.id}
                  type="button"
                  onClick={() => onToggleSelect(r.product.id)}
                  aria-pressed={r.item.selected}
                  className={`inline-flex items-center gap-2 px-3 py-2 min-h-[40px] rounded-lg border text-left cursor-pointer transition-colors ${
                    r.item.selected
                      ? 'bg-emerald-700 border-emerald-700 text-white'
                      : 'bg-white border-emerald-300 hover:border-emerald-600 text-slate-900'
                  }`}
                >
                  <span className="text-sm font-semibold">{r.product.name}</span>
                  <span
                    className={`font-mono text-xs font-bold tabular-nums ${
                      r.item.selected ? 'text-emerald-100' : 'text-emerald-800'
                    }`}
                  >
                    {formatCurrency(r.unitPrice)}/lb
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      r.item.selected ? 'text-white' : 'text-emerald-700'
                    }`}
                  >
                    {r.item.selected ? '✓ En tu lista' : '+ Agregar'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Filter Tabs + Quick Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'all', label: `Todos (${products.length})` },
                { id: 'selected', label: `Mi lista (${summary.selectedCount})` },
                {
                  id: 'in_season',
                  label: `En temporada (${summary.inSeasonCount})`,
                },
                {
                  id: 'arriving',
                  label: `Llegan pronto (${summary.arrivingCount})`,
                },
                {
                  id: 'pantry',
                  label: `Comprados (${summary.pantryCount})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`px-2.5 py-1.5 min-h-[34px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filterTab === tab.id
                    ? theme.activeButtonClass
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={tableSearch}
            onChange={(e) => setTableSearch(e.target.value)}
            placeholder="Filtrar alimento en tu lista..."
            className={`w-full sm:w-56 min-h-[36px] px-3 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 ${theme.ringFocusClass}`}
          />
        </div>
          </>
        )}
      </div>

      {!minimized && (
        <>
      {/* Expandable Healthy Recipe Bar (0 API cost) */}
      {expandedProduct && activeExpandedRecipe && (
        <div className={`p-4 sm:p-5 border-b border-slate-200 ${theme.headerTintClass}`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className={`text-xs font-semibold flex items-center gap-1.5 ${theme.textClass}`}>
                <ChefHat className="w-3.5 h-3.5" />
                Receta saludable incluida (sin consumo de API) · {expandedProduct.name}
              </div>
              <h3 className="text-sm font-semibold text-slate-900 mt-0.5">
                {activeExpandedRecipe.title}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                {activeExpandedRecipe.benefit} ·{' '}
                <span className="font-mono">{activeExpandedRecipe.prepTime}</span> ·{' '}
                <span className="font-mono">{activeExpandedRecipe.caloriesApprox}</span>
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {expandedRecipes.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setRecipeVariantByProduct((prev) => ({
                      ...prev,
                      [expandedProduct.id]:
                        ((prev[expandedProduct.id] ?? 0) + 1) %
                        expandedRecipes.length,
                    }))
                  }
                  className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
                >
                  Otra receta
                </button>
              )}
              <button
                type="button"
                onClick={() => setExpandedRecipeProductId(null)}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="bg-white border border-slate-200/80 rounded-lg p-3">
              <div className="font-semibold text-slate-900 mb-1">Ingredientes</div>
              <ul className="list-disc list-inside space-y-0.5 text-slate-700">
                {activeExpandedRecipe.ingredients.map((ing) => (
                  <li key={ing}>{ing}</li>
                ))}
              </ul>
            </div>
            <div className="bg-white border border-slate-200/80 rounded-lg p-3">
              <div className="font-semibold text-slate-900 mb-1">Preparación</div>
              <ol className="list-decimal list-inside space-y-0.5 text-slate-700">
                {activeExpandedRecipe.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}

      {/* Table Content */}
      {visibleRows.length === 0 ? (
        <div className="p-8 text-center text-xs text-slate-500">
          No hay alimentos en esta vista. Cambia el filtro arriba o agrega productos a tu lista.
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-slate-100 max-h-[440px] overflow-y-auto">
            {visibleRows.map(
              ({
                product,
                item,
                seasonEval,
                shelfInfo,
                unitPrice,
                lineTotal,
                daysSincePurchase,
                daysLeft,
                isLosingFreshness,
              }) => {
                return (
                  <div
                    key={product.id}
                    className={`p-3.5 space-y-3 ${
                      item.selected ? theme.rowSelectedClass : 'bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5 min-w-0">
                      <label className="flex items-start gap-2.5 min-w-0 flex-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.selected}
                          onChange={() => onToggleSelect(product.id)}
                          className="mt-1 w-4 h-4 rounded accent-sky-700 shrink-0 cursor-pointer"
                        />
                        <ProduceVisual product={product} size="sm" />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 truncate">
                            {product.name}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                            <span
                              className={`inline-block px-1.5 py-0.5 text-xs font-medium border rounded ${seasonEval.badgeClass}`}
                            >
                              {seasonEval.shortLabel}
                            </span>
                            <span className="text-xs text-slate-500 font-mono tabular-nums">
                              {formatCurrency(unitPrice)}/{item.unit === 'libra' ? 'lb' : item.unit === 'kg' ? 'kg' : 'ud'}
                            </span>
                          </div>
                          {lineaTiendas(product.tiendas) && (
                            <div className="text-[11px] text-sky-800 mt-0.5">{lineaTiendas(product.tiendas)}</div>
                          )}
                        </div>
                      </label>

                      <div className="text-right shrink-0">
                        <div
                          className={`font-mono text-sm font-bold tabular-nums ${
                            item.selected ? theme.textClass : 'text-slate-400'
                          }`}
                        >
                          {item.selected ? formatCurrency(lineTotal) : '—'}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedRecipeProductId((curr) =>
                              curr === product.id ? null : product.id
                            )
                          }
                          className={`mt-1 inline-flex items-center gap-1 text-xs font-medium cursor-pointer ${theme.textHoverClass}`}
                        >
                          <Utensils className="w-3 h-3" />
                          Receta
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5">
                        <div className="inline-flex items-center border border-slate-200 rounded-md bg-white">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateItem(product.id, {
                                selected: true,
                                quantity: Math.max(1, item.quantity - 1),
                              })
                            }
                            className="p-1.5 text-slate-600 hover:text-slate-900 cursor-pointer"
                            aria-label={`Disminuir cantidad de ${product.name}`}
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2 font-mono font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateItem(product.id, {
                                selected: true,
                                quantity: item.quantity + 1,
                              })
                            }
                            className="p-1.5 text-slate-600 hover:text-slate-900 cursor-pointer"
                            aria-label={`Aumentar cantidad de ${product.name}`}
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <select
                          aria-label={`Unidad para ${product.name}`}
                          value={item.unit}
                          onChange={(e) =>
                            onUpdateItem(product.id, {
                              selected: true,
                              unit: e.target.value as ConsumerListUnit,
                            })
                          }
                          className="h-8 px-2 text-xs bg-white border border-slate-200 rounded-md text-slate-800"
                        >
                          <option value="libra">Libra (500g)</option>
                          <option value="kg">Kilogramo</option>
                          {product.individualUnit && (
                            <option value="unidad">Unidad</option>
                          )}
                        </select>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {!item.purchasedAt ? (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateItem(product.id, {
                                selected: true,
                                purchasedAt: todayIso,
                                consumed: false,
                                freshnessAlertSent: false,
                                freshnessAlertSentAt: null,
                              })
                            }
                            className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 hover:bg-slate-50 rounded-md text-slate-700 cursor-pointer"
                          >
                            Marcar comprado
                          </button>
                        ) : item.consumed ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Consumido
                          </span>
                        ) : (
                          <>
                            <input
                              type="date"
                              aria-label={`Fecha de compra de ${product.name}`}
                              value={item.purchasedAt}
                              max={todayIso}
                              onChange={(e) =>
                                onUpdateItem(product.id, {
                                  purchasedAt: e.target.value || todayIso,
                                  consumed: false,
                                })
                              }
                              className="h-7 px-1.5 text-xs font-mono bg-white border border-slate-200 rounded"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateItem(product.id, { consumed: true })
                              }
                              className={`px-2 py-1 text-xs font-medium rounded ${theme.softBtnClass} cursor-pointer`}
                            >
                              Ya consumí
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {item.purchasedAt && !item.consumed && (
                      <div className="text-xs flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                        <span
                          className={
                            isLosingFreshness
                              ? 'text-amber-800 font-medium'
                              : 'text-slate-600'
                          }
                        >
                          {isLosingFreshness
                            ? `Hace ${daysSincePurchase} d · Empieza a perder frescura`
                            : `Fresco (${daysLeft} d óptimos aprox.)`}
                        </span>
                        {item.freshnessAlertSent && (
                          <span className="font-mono text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5">
                            Aviso único enviado ✓
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              }
            )}
          </div>

          {/* Desktop High-Density Table */}
          <div className="hidden md:block overflow-x-auto max-h-[520px] overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                <tr>
                  <th className="py-2.5 pl-4 pr-2 w-10">Comprar</th>
                  <th className="py-2.5 px-2">Alimento y temporada para la fecha</th>
                  <th className="py-2.5 px-2">Cantidad y unidad</th>
                  <th className="py-2.5 px-2 text-right">Precio ref.</th>
                  <th className="py-2.5 px-2 text-right">Subtotal est.</th>
                  <th className="py-2.5 px-2">Compra y aviso único de frescura</th>
                  <th className="py-2.5 pl-2 pr-4 text-right">Receta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {visibleRows.map(
                  ({
                    product,
                    item,
                    seasonEval,
                    shelfInfo,
                    unitPrice,
                    lineTotal,
                    daysSincePurchase,
                    daysLeft,
                    isLosingFreshness,
                  }) => (
                    <tr
                      key={product.id}
                      className={`transition-colors ${
                        item.selected
                          ? theme.rowSelectedClass
                          : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <td className="py-3 pl-4 pr-2 align-middle">
                        <input
                          type="checkbox"
                          aria-label={`Incluir ${product.name} en lista de mercado`}
                          checked={item.selected}
                          onChange={() => onToggleSelect(product.id)}
                          className="w-4 h-4 rounded accent-sky-700 cursor-pointer"
                        />
                      </td>

                      <td className="py-3 px-2 align-middle">
                        <div className="flex items-center gap-2.5">
                          <ProduceVisual product={product} size="sm" />
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onInspectProduct(product)}
                              className="font-semibold text-slate-900 hover:underline text-left cursor-pointer"
                            >
                              {product.name}
                            </button>
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                              <span
                                className={`inline-block px-1.5 py-0.5 text-xs font-medium border rounded ${seasonEval.badgeClass}`}
                                title={seasonEval.detail}
                              >
                                {seasonEval.shortLabel}
                              </span>
                              <span className="text-xs text-slate-500">
                                {seasonEval.detail}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-2 align-middle whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <div className="inline-flex items-center border border-slate-200 rounded-md bg-white">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateItem(product.id, {
                                  selected: true,
                                  quantity: Math.max(1, item.quantity - 1),
                                })
                              }
                              className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
                              aria-label={`Disminuir ${product.name}`}
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2 font-mono font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateItem(product.id, {
                                  selected: true,
                                  quantity: item.quantity + 1,
                                })
                              }
                              className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
                              aria-label={`Aumentar ${product.name}`}
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <select
                            aria-label={`Unidad de ${product.name}`}
                            value={item.unit}
                            onChange={(e) =>
                              onUpdateItem(product.id, {
                                selected: true,
                                unit: e.target.value as ConsumerListUnit,
                              })
                            }
                            className="h-8 px-2 text-xs bg-white border border-slate-200 rounded-md text-slate-800"
                          >
                            <option value="libra">lb (500 g)</option>
                            <option value="kg">kg</option>
                            {product.individualUnit && (
                              <option value="unidad">ud</option>
                            )}
                          </select>
                        </div>
                      </td>

                      <td className="py-3 px-2 align-middle text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {formatCurrency(unitPrice)}
                        <span className="text-xs text-slate-400">
                          /{item.unit === 'libra' ? 'lb' : item.unit === 'kg' ? 'kg' : 'ud'}
                        </span>
                        {lineaTiendas(product.tiendas) && (
                          <div className="text-[11px] text-sky-800 font-sans whitespace-normal max-w-[180px] ml-auto">{lineaTiendas(product.tiendas)}</div>
                        )}
                      </td>

                      <td className="py-3 px-2 align-middle text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                        <span
                          className={
                            item.selected ? theme.textClass : 'text-slate-400'
                          }
                        >
                          {item.selected ? formatCurrency(lineTotal) : '—'}
                        </span>
                      </td>

                      <td className="py-3 px-2 align-middle">
                        {!item.purchasedAt ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateItem(product.id, {
                                  selected: true,
                                  purchasedAt: todayIso,
                                  consumed: false,
                                  freshnessAlertSent: false,
                                  freshnessAlertSentAt: null,
                                })
                              }
                              className="px-2.5 py-1 text-xs font-medium bg-white border border-slate-200 hover:bg-slate-50 rounded-md text-slate-700 whitespace-nowrap cursor-pointer"
                            >
                              Marcar comprado
                            </button>
                            <span className="text-xs text-slate-400 whitespace-nowrap">
                              Vida: ~{shelfInfo.optimalDays} d
                            </span>
                          </div>
                        ) : item.consumed ? (
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                              <Check className="w-3.5 h-3.5" />
                              Consumido
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateItem(product.id, {
                                  purchasedAt: null,
                                  consumed: false,
                                  freshnessAlertSent: false,
                                  freshnessAlertSentAt: null,
                                })
                              }
                              className="text-xs text-slate-400 hover:text-slate-700 underline cursor-pointer"
                            >
                              Reiniciar
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="date"
                                aria-label={`Fecha de compra de ${product.name}`}
                                value={item.purchasedAt}
                                max={todayIso}
                                onChange={(e) =>
                                  onUpdateItem(product.id, {
                                    purchasedAt: e.target.value || todayIso,
                                    consumed: false,
                                  })
                                }
                                className="h-7 px-1.5 text-xs font-mono bg-white border border-slate-200 rounded text-slate-800"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateItem(product.id, { consumed: true })
                                }
                                className={`px-2 py-1 text-xs font-medium rounded whitespace-nowrap cursor-pointer ${theme.softBtnClass}`}
                              >
                                Consumí
                              </button>
                            </div>
                            <div className="text-xs flex items-center gap-1.5">
                              <span
                                className={
                                  isLosingFreshness
                                    ? 'text-amber-800 font-medium'
                                    : 'text-slate-500'
                                }
                              >
                                {isLosingFreshness
                                  ? `Hace ${daysSincePurchase} d · Pierde frescura`
                                  : `Fresco · quedan ~${daysLeft} d`}
                              </span>
                              {item.freshnessAlertSent && (
                                <span className="font-mono text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5">
                                  Aviso 1x ✓
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </td>

                      <td className="py-3 pl-2 pr-4 align-middle text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedRecipeProductId((curr) =>
                              curr === product.id ? null : product.id
                            )
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                            expandedRecipeProductId === product.id
                              ? theme.primaryBtnClass
                              : theme.softBtnClass
                          }`}
                        >
                          <Utensils className="w-3 h-3" />
                          Receta
                        </button>
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
        </>
      )}
    </section>
  );
}
