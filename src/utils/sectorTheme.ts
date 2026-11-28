import type { MarketSector } from '../types/market.ts';

export interface SectorTheme {
  label: string;
  shortDesc: string;
  breadcrumbPrefix: string;
  footerScope: string;
  // Selector & container surfaces
  cardClass: string;
  stickyCardClass: string;
  badgeClass: string;
  dotClass: string;
  activeButtonClass: string;
  inactiveButtonClass: string;
  descClass: string;
  // Section & surface accents for adapted content
  sectionBorderClass: string;
  headerTintClass: string;
  softCardClass: string;
  rowSelectedClass: string;
  cardHoverClass: string;
  // Typography & interactive accents
  textClass: string;
  textDarkClass: string;
  textHoverClass: string;
  primaryBtnClass: string;
  softBtnClass: string;
  progressBarClass: string;
  // Form & nav states
  ringFocusClass: string;
  borderFocusClass: string;
  sidebarActiveBadgeClass: string;
  mobileNavActiveTextClass: string;
  mobileNavActiveBarClass: string;
  // Chart hex colors
  primaryChartHex: string;
  primaryChartFillRgba: string;
}

export const SECTOR_THEME: Record<MarketSector, SectorTheme> = {
  mayorista: {
    label: 'Mayorista',
    shortDesc: 'Empaques, fletes y análisis técnico de centrales',
    breadcrumbPrefix: 'Centrales Mayoristas · Colombia (COP)',
    footerScope: 'Centrales mayoristas y distribución en Colombia',
    cardClass: 'bg-emerald-50/45 border-emerald-200',
    stickyCardClass: 'bg-emerald-50/95 border-emerald-200',
    badgeClass: 'text-emerald-800 bg-emerald-100/90 border-emerald-200',
    dotClass: 'bg-emerald-600',
    activeButtonClass: 'bg-emerald-700 text-white shadow-sm font-semibold',
    inactiveButtonClass:
      'text-slate-700 hover:bg-emerald-50 hover:text-emerald-800',
    descClass: 'text-emerald-900/80',
    sectionBorderClass: 'border-t-2 border-t-emerald-600',
    headerTintClass: 'bg-emerald-50/40',
    softCardClass: 'bg-emerald-50/45 border-emerald-200/80',
    rowSelectedClass: 'bg-emerald-50/45',
    cardHoverClass: 'hover:border-emerald-300 hover:bg-emerald-50/30',
    textClass: 'text-emerald-700',
    textDarkClass: 'text-emerald-800',
    textHoverClass: 'text-emerald-700 hover:text-emerald-800',
    primaryBtnClass: 'text-white bg-emerald-700 hover:bg-emerald-800',
    softBtnClass: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
    progressBarClass: 'bg-emerald-600',
    ringFocusClass:
      'focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600',
    borderFocusClass: 'focus:outline-none focus:border-emerald-700',
    sidebarActiveBadgeClass: 'text-emerald-200',
    mobileNavActiveTextClass: 'text-emerald-700 font-semibold',
    mobileNavActiveBarClass: 'bg-emerald-700',
    primaryChartHex: '#15803d',
    primaryChartFillRgba: 'rgba(21, 128, 61, 0.11)',
  },
  tendero: {
    label: 'Tendero',
    shortDesc: 'Costo de surtido, precio sugerido y margen',
    breadcrumbPrefix: 'Comercio y Fruvers · Colombia (COP)',
    footerScope: 'Plazas de mercado, fruvers y tiendas en Colombia',
    cardClass: 'bg-amber-50/50 border-amber-200',
    stickyCardClass: 'bg-amber-50/95 border-amber-200',
    badgeClass: 'text-amber-900 bg-amber-100/90 border-amber-200',
    dotClass: 'bg-amber-600',
    activeButtonClass: 'bg-amber-600 text-white shadow-sm font-semibold',
    inactiveButtonClass:
      'text-slate-700 hover:bg-amber-50 hover:text-amber-900',
    descClass: 'text-amber-900/80',
    sectionBorderClass: 'border-t-2 border-t-amber-500',
    headerTintClass: 'bg-amber-50/45',
    softCardClass: 'bg-amber-50/55 border-amber-200/80',
    rowSelectedClass: 'bg-amber-50/45',
    cardHoverClass: 'hover:border-amber-300 hover:bg-amber-50/35',
    textClass: 'text-amber-700',
    textDarkClass: 'text-amber-900',
    textHoverClass: 'text-amber-700 hover:text-amber-800',
    primaryBtnClass: 'text-white bg-amber-600 hover:bg-amber-700',
    softBtnClass: 'bg-amber-50 text-amber-800 hover:bg-amber-100',
    progressBarClass: 'bg-amber-600',
    ringFocusClass:
      'focus:outline-none focus:ring-2 focus:ring-amber-600/20 focus:border-amber-600',
    borderFocusClass: 'focus:outline-none focus:border-amber-700',
    sidebarActiveBadgeClass: 'text-amber-100',
    mobileNavActiveTextClass: 'text-amber-700 font-semibold',
    mobileNavActiveBarClass: 'bg-amber-600',
    primaryChartHex: '#b45309',
    primaryChartFillRgba: 'rgba(180, 83, 9, 0.11)',
  },
  consumidor: {
    label: 'Consumidor',
    shortDesc: 'Precios por libra, nutrición y temporadas en casa',
    breadcrumbPrefix: 'Mercado del Hogar · Colombia (COP)',
    footerScope: 'Precios para tu hogar y familia en Colombia',
    cardClass: 'bg-sky-50/50 border-sky-200',
    stickyCardClass: 'bg-sky-50/95 border-sky-200',
    badgeClass: 'text-sky-900 bg-sky-100/90 border-sky-200',
    dotClass: 'bg-sky-600',
    activeButtonClass: 'bg-sky-700 text-white shadow-sm font-semibold',
    inactiveButtonClass: 'text-slate-700 hover:bg-sky-50 hover:text-sky-900',
    descClass: 'text-sky-900/80',
    sectionBorderClass: 'border-t-2 border-t-sky-600',
    headerTintClass: 'bg-sky-50/45',
    softCardClass: 'bg-sky-50/55 border-sky-200/80',
    rowSelectedClass: 'bg-sky-50/45',
    cardHoverClass: 'hover:border-sky-300 hover:bg-sky-50/35',
    textClass: 'text-sky-700',
    textDarkClass: 'text-sky-900',
    textHoverClass: 'text-sky-700 hover:text-sky-800',
    primaryBtnClass: 'text-white bg-sky-700 hover:bg-sky-800',
    softBtnClass: 'bg-sky-50 text-sky-800 hover:bg-sky-100',
    progressBarClass: 'bg-sky-600',
    ringFocusClass:
      'focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-600',
    borderFocusClass: 'focus:outline-none focus:border-sky-700',
    sidebarActiveBadgeClass: 'text-sky-200',
    mobileNavActiveTextClass: 'text-sky-700 font-semibold',
    mobileNavActiveBarClass: 'bg-sky-700',
    primaryChartHex: '#0369a1',
    primaryChartFillRgba: 'rgba(3, 105, 161, 0.11)',
  },
};
