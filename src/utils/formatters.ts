import type { MonthStage, SeasonStatus } from '../types/market.ts';
import { SEMANA_SIPSA, FECHA_DIARIO, FECHA_CORABASTOS } from './fechasDatos.ts';

export const MONTH_NAMES = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

export const MONTH_FULL = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

export const CURRENT_MONTH_INDEX = 10; // Noviembre (0-indexed)

export function formatCurrency(value: number): string {
  return `$${Math.round(value).toLocaleString('es-CO')}`;
}

export function formatPct(value: number): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(1)}%`;
}

export function formatSpreadPct(wholesale: number, retail: number): number {
  if (wholesale <= 0) return 0;
  return ((retail - wholesale) / wholesale) * 100;
}

/** En Colombia 1 libra equivale a 500 gramos (0.5 kg). */
export function pricePerPound(pricePerKg: number): number {
  return Math.round((pricePerKg * 0.5) / 10) * 10;
}

export function computeIndividualPrice(
  pricePerKg: number,
  unit: { avgGrams: number } | null | undefined
): number | null {
  if (!unit || unit.avgGrams <= 0) return null;
  return Math.round((pricePerKg * (unit.avgGrams / 1000)) / 10) * 10;
}

export function formatTimeAgo(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const diffSec = Math.max(0, Math.floor(diffMs / 1000));
  if (diffSec < 15) return 'Justo ahora';
  if (diffSec < 60) return `Hace ${diffSec} s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Hace ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  return `Hace ${diffDays} d`;
}

export const SEASON_STATUS_META: Record<
  SeasonStatus,
  {
    label: string;
    shortLabel: string;
    textClass: string;
    bgClass: string;
    description: string;
  }
> = {
  en_cosecha: {
    label: 'Precio bajo de temporada',
    shortLabel: 'Precio bajo',
    textClass: 'text-emerald-700',
    bgClass: 'bg-emerald-50',
    description: 'Según el SIPSA, en este mes el precio suele estar por debajo de su promedio del año.',
  },
  proxima_cosecha: {
    label: 'Bajará pronto',
    shortLabel: 'Baja pronto',
    textClass: 'text-amber-700',
    bgClass: 'bg-amber-50',
    description: 'Según el SIPSA, el precio suele bajar el próximo mes.',
  },
  temporada_baja: {
    label: 'Precio alto de temporada',
    shortLabel: 'Precio alto',
    textClass: 'text-rose-700',
    bgClass: 'bg-rose-50',
    description: 'Según el SIPSA, en este mes el precio suele estar por encima de su promedio del año.',
  },
  todo_el_ano: {
    label: 'Precio estable o sin dato',
    shortLabel: 'Estable',
    textClass: 'text-slate-700',
    bgClass: 'bg-slate-100',
    description: 'El precio varía poco en el año, o el SIPSA no tiene serie mensual de este producto.',
  },
};

export const MONTH_STAGE_META: Record<
  MonthStage,
  { label: string; cellClass: string; textClass: string }
> = {
  pico: {
    label: 'Precio más bajo',
    cellClass: 'bg-emerald-600 text-white',
    textClass: 'text-emerald-700',
  },
  cosecha: {
    label: 'Precio bajo',
    cellClass: 'bg-emerald-200 text-emerald-900',
    textClass: 'text-emerald-700',
  },
  siembra: {
    label: 'Precio alto',
    cellClass: 'bg-amber-100 text-amber-900',
    textClass: 'text-amber-800',
  },
  reposo: {
    label: 'Precio más alto',
    cellClass: 'bg-slate-100 text-slate-400',
    textClass: 'text-slate-500',
  },
  sindato: {
    label: 'Sin dato',
    cellClass: 'bg-white text-slate-300 border border-dashed border-slate-300',
    textClass: 'text-slate-400',
  },
};

/** Tendencia semanal SIPSA codificada como -3..3 (signos del anexo: +, ++, +++, -, --, ---, =). */
export function formatTend(value: number): string {
  const v = Math.round(value);
  if (v >= 3) return '▲ Sube mucho';
  if (v === 2) return '▲ Sube';
  if (v === 1) return '▲ Sube poco';
  if (v <= -3) return '▼ Baja mucho';
  if (v === -2) return '▼ Baja';
  if (v === -1) return '▼ Baja poco';
  return '= Estable';
}

/** Etiqueta de la fuente del precio mayorista. */
export function etiquetaFuente(p: { verified?: boolean; source?: string | null }): string {
  if (!p.verified) return 'Sin dato oficial';
  if (p.source === 'Corabastos') return `Corabastos · ${FECHA_CORABASTOS}`;
  if (p.source?.includes('mensual')) return 'SIPSA · octubre';
  return `SIPSA · semana ${SEMANA_SIPSA}`;
}

/** Línea corta con el precio del boletín diario de Corabastos. */
export function lineaCorabastos(c: { porKg: number | null; primera: number; empaque: string; cant: number; variacion: string } | null | undefined): string | null {
  if (!c) return null;
  const fmt = (n: number) => '$' + Math.round(n).toLocaleString('es-CO');
  const v = /baj/i.test(c.variacion) ? ' ▼' : /sub/i.test(c.variacion) ? ' ▲' : '';
  if (c.porKg) return `Corabastos ${FECHA_CORABASTOS} ${fmt(c.porKg)}/kg${v}`;
  const unidad = c.cant > 1 ? ` (${fmt(c.primera / c.cant)} c/u)` : '';
  return `Corabastos ${FECHA_CORABASTOS} ${fmt(c.primera)} ${c.empaque}${unidad}${v}`;
}

export function lineaSipsaDiario(d: { fecha: string; ciudades: { ciudad: string; precio: number; var: number | null }[] } | null | undefined): string | null {
  if (!d) return null;
  const bog = d.ciudades.find((c) => c.ciudad.startsWith('Bogotá'));
  if (!bog) return null;
  const v = bog.var === null ? '' : bog.var === 0 ? ' (= día anterior)' : ` (${bog.var > 0 ? '▲ +' : '▼ '}${bog.var.toLocaleString('es-CO')} %)`;
  return `SIPSA diario ${FECHA_DIARIO}: $${bog.precio.toLocaleString('es-CO')}/kg${v}`;
}

export type TiendaPub = {
  tienda: string; nombre: string; empaque: string; precio: number; porKg: number | null; unidades: number | null;
  fecha?: string; url?: string; promo?: boolean; ciudad?: string;
  mayor?: number | null; mayorPorKg?: number | null; mayorDesde?: string | null;
};

// Solo las tiendas que publican precio al por mayor. Es lo que le sirve al tendero.
export function lineaTiendasMayor(t: TiendaPub[] | null | undefined): string | null {
  if (!t || !t.length) return null;
  const f = (n: number) => '$' + Math.round(n).toLocaleString('es-CO');
  const con = t.filter((x) => x.mayor);
  if (!con.length) return null;
  return con
    .map((x) => {
      const precio = x.mayorPorKg ? `${f(x.mayorPorKg)}/kg` : `${f(x.mayor as number)} ${x.empaque}`;
      return `${x.tienda} ${precio}${x.mayorDesde ? ` desde ${x.mayorDesde}` : ''}`;
    })
    .join(' · ');
}

export function lineaTiendas(t: { tienda: string; precio: number; porKg: number | null; unidades: number | null; empaque: string }[] | null | undefined): string | null {
  if (!t || !t.length) return null;
  const f = (n: number) => '$' + Math.round(n).toLocaleString('es-CO');
  return t
    .map((x) => (x.porKg ? `${x.tienda} ${f(x.porKg)}/kg` : `${x.tienda} ${f(x.precio)} ${x.unidades && x.unidades > 1 ? x.empaque : 'c/u'}`))
    .join(' · ');
}
