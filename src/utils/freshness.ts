import type {
  AgriculturalProduct,
  ConsumerListUnit,
  FreshnessNotificationPrefs,
  ProductCategory,
} from '../types/market.ts';
import {
  MONTH_NAMES,
  computeIndividualPrice,
  pricePerPound,
} from './formatters.ts';

export const DEFAULT_FRESHNESS_PREFS: FreshnessNotificationPrefs = {
  notifyApp: true,
  notifyEmail: false,
  email: '',
  daysBeforeExpiry: null,
  oncePerProduct: true,
  skipLongShelfLife: false,
};

export function normalizeFreshnessPrefs(
  raw?: Partial<FreshnessNotificationPrefs> | null
): FreshnessNotificationPrefs {
  return {
    notifyApp: raw?.notifyApp ?? DEFAULT_FRESHNESS_PREFS.notifyApp,
    notifyEmail: raw?.notifyEmail ?? DEFAULT_FRESHNESS_PREFS.notifyEmail,
    email: typeof raw?.email === 'string' ? raw.email : '',
    daysBeforeExpiry:
      typeof raw?.daysBeforeExpiry === 'number' &&
      Number.isFinite(raw.daysBeforeExpiry) &&
      raw.daysBeforeExpiry >= 1
        ? Math.min(60, Math.round(raw.daysBeforeExpiry))
        : null,
    oncePerProduct: raw?.oncePerProduct ?? DEFAULT_FRESHNESS_PREFS.oncePerProduct,
    skipLongShelfLife:
      raw?.skipLongShelfLife ?? DEFAULT_FRESHNESS_PREFS.skipLongShelfLife,
  };
}

export interface ShelfLifeInfo {
  optimalDays: number;
  warnAtDays: number;
  daysBeforeExpiry: number;
  conservationNote: string;
}

export function parseShelfLifeInfo(
  shelfLife: string,
  category: ProductCategory,
  daysBeforeExpiryOverride?: number | null
): ShelfLifeInfo {
  const lower = shelfLife.toLowerCase();

  // Handle dual fresh vs vacuum/frozen/paraffin descriptions (use the household fresh segment when present)
  const freshPartMatch = lower.match(
    /(\d+)\s*(?:–|-|a)?\s*(\d+)?\s*(d[ií]as|meses)\s*(?:fresc[oa]|al corte|molida|en hielo)?/
  );
  const explicitFreshAfterSlash = lower.match(
    /\/\s*(\d+)\s*(?:–|-|a)?\s*(\d+)?\s*(d[ií]as|meses)/
  );

  let minVal = 7;
  let unit: 'dias' | 'meses' = 'dias';

  if (explicitFreshAfterSlash && (lower.includes('fresc') || lower.includes('al corte') || lower.includes('molida'))) {
    minVal = Number(explicitFreshAfterSlash[1]);
    unit = explicitFreshAfterSlash[3].startsWith('mes') ? 'meses' : 'dias';
  } else if (freshPartMatch) {
    minVal = Number(freshPartMatch[1]);
    unit = freshPartMatch[3].startsWith('mes') ? 'meses' : 'dias';
  } else if (category === 'Granos y Legumbres') {
    minVal = 12;
    unit = 'meses';
  }

  const optimalDays = unit === 'meses' ? minVal * 30 : minVal;
  const autoWarnAtDays =
    optimalDays <= 5
      ? Math.max(2, optimalDays - 1)
      : optimalDays <= 14
        ? Math.max(3, Math.floor(optimalDays * 0.7))
        : optimalDays <= 60
          ? Math.max(7, Math.floor(optimalDays * 0.72))
          : Math.max(60, Math.floor(optimalDays * 0.75));

  let warnAtDays = autoWarnAtDays;
  if (
    typeof daysBeforeExpiryOverride === 'number' &&
    Number.isFinite(daysBeforeExpiryOverride) &&
    daysBeforeExpiryOverride >= 1
  ) {
    const clampedLead = Math.min(
      Math.max(1, optimalDays - 1),
      Math.round(daysBeforeExpiryOverride)
    );
    warnAtDays = Math.max(1, optimalDays - clampedLead);
  }

  return {
    optimalDays,
    warnAtDays,
    daysBeforeExpiry: Math.max(1, optimalDays - warnAtDays),
    conservationNote: shelfLife,
  };
}

export function computeDaysBetween(
  fromDateIso: string,
  toDateIso: string
): number {
  const from = new Date(`${fromDateIso.slice(0, 10)}T12:00:00Z`).getTime();
  const to = new Date(`${toDateIso.slice(0, 10)}T12:00:00Z`).getTime();
  if (!Number.isFinite(from) || !Number.isFinite(to)) return 0;
  return Math.max(0, Math.floor((to - from) / (1000 * 60 * 60 * 24)));
}

export function getTodayIsoDate(): string {
  // Align with current local date in workspace
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeItemUnitPrice(
  product: AgriculturalProduct,
  unit: ConsumerListUnit
): number {
  if (unit === 'kg') return product.retailPrice;
  if (unit === 'unidad' && product.individualUnit) {
    return (
      computeIndividualPrice(product.retailPrice, product.individualUnit) ??
      pricePerPound(product.retailPrice)
    );
  }
  return pricePerPound(product.retailPrice);
}

export interface DateSeasonEvaluation {
  status: 'pico' | 'cosecha' | 'llega_fecha' | 'baja';
  shortLabel: string;
  detail: string;
  badgeClass: string;
  isRecommendedForDate: boolean;
  isArrivingForDate: boolean;
}

export function evaluateDateSeasonality(
  product: AgriculturalProduct,
  plannedDateStr: string
): DateSeasonEvaluation {
  // Sin serie de precios del SIPSA no hay temporada que evaluar.
  if (product.sinCalendario) {
    return {
      status: 'baja',
      shortLabel: 'Sin dato de temporada',
      detail: 'El SIPSA no tiene serie mensual suficiente para este producto',
      badgeClass: 'bg-slate-50 text-slate-700 border-slate-200',
      isRecommendedForDate: false,
      isArrivingForDate: false,
    };
  }
  // Carnes y pollo no se marcan como temporada ni como recomendadas.
  if (product.category === 'Carnes y Pollo') {
    return {
      status: 'baja',
      shortLabel: 'Sin temporada',
      detail: 'Se compra según necesidad, no por temporada',
      badgeClass: 'bg-slate-50 text-slate-700 border-slate-200',
      isRecommendedForDate: false,
      isArrivingForDate: false,
    };
  }
  return evaluateSeasonalityByCalendar(product, plannedDateStr);
}

function evaluateSeasonalityByCalendar(
  product: AgriculturalProduct,
  plannedDateStr: string
): DateSeasonEvaluation {
  const parsed = new Date(`${plannedDateStr.slice(0, 10)}T12:00:00`);
  const monthIdx = Number.isFinite(parsed.getTime()) ? parsed.getMonth() : 10;
  const nextMonthIdx = (monthIdx + 1) % 12;

  const stage = product.monthlyCalendar[monthIdx] ?? 'cosecha';
  const nextStage = product.monthlyCalendar[nextMonthIdx] ?? 'cosecha';
  const monthName = MONTH_NAMES[monthIdx];
  const nextMonthName = MONTH_NAMES[nextMonthIdx];

  if (stage === 'pico') {
    return {
      status: 'pico',
      shortLabel: `Precio más bajo (${monthName})`,
      detail: 'Según el SIPSA, es de sus meses más baratos del año',
      badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      isRecommendedForDate: true,
      isArrivingForDate: false,
    };
  }

  if (stage === 'cosecha') {
    const comingPeak = nextStage === 'pico';
    return {
      status: 'cosecha',
      shortLabel: `Precio bajo (${monthName})`,
      detail: comingPeak
        ? `Precio bajo; suele bajar más en ${nextMonthName}`
        : 'Según el SIPSA, suele estar por debajo de su promedio',
      badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
      isRecommendedForDate: true,
      isArrivingForDate: comingPeak,
    };
  }

  if (
    stage === 'siembra' ||
    nextStage === 'cosecha' ||
    nextStage === 'pico' ||
    product.seasonStatus === 'proxima_cosecha'
  ) {
    // Find nearest upcoming harvest/peak month
    let arrivalMonth = nextMonthName;
    for (let offset = 1; offset <= 11; offset++) {
      const idx = (monthIdx + offset) % 12;
      const st = product.monthlyCalendar[idx];
      if (st === 'pico' || st === 'cosecha') {
        arrivalMonth = MONTH_NAMES[idx];
        break;
      }
    }
    return {
      status: 'llega_fecha',
      shortLabel: `Baja en ${arrivalMonth}`,
      detail:
        product.upcomingEstimate ??
        `Según el SIPSA, el precio suele bajar en ${arrivalMonth}`,
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
      isRecommendedForDate: false,
      isArrivingForDate: true,
    };
  }

  // Off-season (reposo): find when next harvest arrives
  let nextHarvest = nextMonthName;
  for (let offset = 1; offset <= 11; offset++) {
    const idx = (monthIdx + offset) % 12;
    const st = product.monthlyCalendar[idx];
    if (st === 'pico' || st === 'cosecha') {
      nextHarvest = MONTH_NAMES[idx];
      break;
    }
  }

  return {
    status: 'baja',
    shortLabel: `Precio alto (${monthName})`,
    detail: `Según el SIPSA, suele bajar en ${nextHarvest}`,
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    isRecommendedForDate: false,
    isArrivingForDate: false,
  };
}
