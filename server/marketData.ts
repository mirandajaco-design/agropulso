import type {
  AgriculturalProduct,
  AlertRule,
  ColombiaRegionId,
  HistoricalPoint,
  IndividualUnitSpec,
  MarketAlertEvent,
  MonthStage,
  SeasonStatus,
  NutritionalInfo,
  RegionalPriceEntry,
} from '../src/types/market.ts';
import {
  EXTRA_PRODUCT_DATA,
  EXTRA_RAW_PRODUCT_DEFS,
  type RawProductDef,
} from './extraProducts.ts';
import SIPSA from '../src/data/sipsa.json';
import SIPSA_MENSUAL from '../src/data/sipsa-mensual.json';
import SIPSA_EXTRA from '../src/data/sipsa-extra.json';
import TCAC from '../src/data/tcac.json';
import ORIGEN from '../src/data/origen.json';
import SIPSA_P from '../src/data/sipsa-p.json';
import CORABASTOS from '../src/data/corabastos.json';
type CoraRow = { nombre: string; empaque: string; extra: number; primera: number; porKg: number | null; variacion: string; cant: number };
import TIENDAS from '../src/data/tiendas.json';
const TIENDAS_D = TIENDAS as unknown as { fecha: string; url: string; productos: Record<string, { tienda: string; nombre: string; empaque: string; precio: number; porKg: number | null; unidades: number | null; fecha?: string; url?: string; promo?: boolean; ciudad?: string; mayor?: number | null; mayorPorKg?: number | null; mayorDesde?: string | null }[]> };
import SIPSA_DIARIO from '../src/data/sipsa-diario.json';
const DIARIO = SIPSA_DIARIO as unknown as { fecha: string; productos: Record<string, { nombre: string; ciudades: Record<string, { precio: number; var: number | null }> }> };
const CORA = (CORABASTOS as unknown as { productos: Record<string, CoraRow> }).productos;
const SP = SIPSA_P as unknown as Record<string, { mercado: string; anios: Record<string, Record<string, number>> }>;
const ORIGEN_ROWS = ORIGEN as unknown as Record<string, { ali: string; top: [string, number][]; t: number }>;

type TcacRow = { codigo: number; nombre: string; kcal?: number; prot?: number; carb?: number; fibra?: number; grasa?: number; potasio?: number; calcio?: number; hierro?: number; vitC?: number; vitA?: number; magnesio?: number; zinc?: number; folatos?: number };
const TCAC_ROWS = TCAC as Record<string, TcacRow>;
const fmtN = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(n < 1 ? 2 : 1)).replace('.', ',');
/** Nutrición solo desde la TCAC 2015 del ICBF; sin entrada, se declara «sin dato». */
function nutricionTcac(id: string): NutritionalInfo {
  const t = TCAC_ROWS[id];
  if (!t || t.kcal == null) {
    return {
      servingBasis: 'Sin dato en la TCAC 2015 (ICBF)',
      caloriesKcal: 0,
      proteinG: 0,
      carbsG: 0,
      fiberG: null,
      fatG: 0,
      highlightNutrients: [],
      nutritionalSummary: 'Este producto no aparece crudo en la Tabla de Composición de Alimentos Colombianos 2015.',
      sinDato: true,
    };
  }
  const micro: [string, number | undefined, string][] = [
    ['Potasio', t.potasio, 'mg'], ['Vitamina C', t.vitC, 'mg'], ['Hierro', t.hierro, 'mg'], ['Calcio', t.calcio, 'mg'],
    ['Vitamina A', t.vitA, 'µg ER'], ['Magnesio', t.magnesio, 'mg'], ['Zinc', t.zinc, 'mg'], ['Folatos', t.folatos, 'µg'],
  ];
  return {
    servingBasis: `Por 100 g · TCAC 2015, código ${t.codigo}`,
    caloriesKcal: t.kcal,
    proteinG: t.prot ?? 0,
    carbsG: t.carb ?? 0,
    fiberG: t.fibra ?? null,
    fatG: t.grasa ?? 0,
    highlightNutrients: micro
      .filter(([, v]) => v != null)
      .slice(0, 4)
      .map(([name, v, u]) => ({ name, amount: `${fmtN(v as number)} ${u}` })),
    nutritionalSummary: `Valores de «${t.nombre}» en la Tabla de Composición de Alimentos Colombianos 2015 del ICBF (por 100 g de parte comestible).`,
    fuente: 'ICBF – TCAC 2015',
  };
}

const SIN_FICHA = 'Ficha técnica en preparación.';
/** Productos del anexo SIPSA sin ficha propia: precio oficial, sin datos de cultivo. */
const EXTRA_DEFS: RawProductDef[] = (SIPSA_EXTRA as { id: string; name: string; category: string; base: number; mercados: number }[]).map((e, i) => ({
  id: e.id,
  name: e.name,
  variety: `SIPSA · ${e.mercados} ${e.mercados === 1 ? 'mercado' : 'mercados'}`,
  category: e.category as RawProductDef['category'],
  imageUrl: '',
  accentHex: '#6B7280',
  wholesalePrice: e.base,
  retailPrice: Math.round((e.base * 1.45) / 10) * 10,
  wholesaleMinUnit: 'kg',
  wholesalePackKg: 1,
  retailUnit: 'kg',
  change24hWholesale: 0,
  change24hRetail: 0,
  change30dWholesale: 0,
  change30dRetail: 0,
  historicalAvgWholesale: e.base,
  historicalAvgRetail: Math.round((e.base * 1.45) / 10) * 10,
  seasonStatus: 'todo_el_ano',
  seasonWindow: 'Sin calendario de cosecha',
  upcomingEstimate: null,
  supplyVolumeIndex: 50,
  monthlyCalendar: Array(12).fill('cosecha'),
  characteristics: {
    botanicalName: '',
    originRegions: [],
    caliber: SIN_FICHA,
    qualityMetrics: [],
    storageTemp: '—',
    humidity: '—',
    shelfLife: '—',
    flavorProfile: SIN_FICHA,
    buyerTipWholesale: 'Precio mayorista oficial del SIPSA-DANE para la semana del 21 al 27 de noviembre de 2026.',
    buyerTipRetail: 'El precio al consumidor es una estimación de AgroPulso.',
  },
  seed: 100 + i,
}));
const EXTRA_IDS = new Set(EXTRA_DEFS.map((d) => d.id));

type SipsaHub = { market: string; min: number; max: number; med: number; tend: string; sipsaName: string };
const SIPSA_PRODUCTS = (SIPSA as { productos: Record<string, Record<string, SipsaHub>> }).productos;
const SIPSA_DATE_ISO = '2026-11-27T12:00:00-05:00';

const MENSUAL = (SIPSA_MENSUAL as { productos: Record<string, { nombre: string; ciudades: Record<string, Record<string, number>> }> }).productos;
const MES_CORTO = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
/** Serie mensual real (SIPSA): Bogotá si tiene al menos 6 meses; si no, la ciudad con más meses. */
function serieMensual(id: string): { ciudad: string; puntos: [string, number][] } | null {
  const m = MENSUAL[id];
  if (!m) return null;
  const ciudades = Object.entries(m.ciudades).sort((a, b) => Object.keys(b[1]).length - Object.keys(a[1]).length);
  const bog = m.ciudades.bogota;
  const [ciudad, serie] = bog && Object.keys(bog).length >= 6 ? ['bogota', bog] : ciudades[0] ?? [null, null];
  if (!ciudad || !serie || Object.keys(serie).length < 4) return null;
  return { ciudad, puntos: Object.entries(serie).sort(([a], [b]) => a.localeCompare(b)) };
}
function historialReal(serie: [string, number][], actual: number, ratio: number): HistoricalPoint[] {
  const all: [string, number][] = [...serie, ['2026-11', actual]];
  const porMes: Record<number, number[]> = {};
  for (const [k, v] of all) (porMes[Number(k.slice(5)) - 1] ??= []).push(v);
  const media = Math.round(all.reduce((a, [, v]) => a + v, 0) / all.length);
  return all.map(([k, v]) => {
    const yr = Number(k.slice(0, 4));
    const m = Number(k.slice(5)) - 1;
    const mismos = porMes[m];
    return {
      date: `${k}-01`,
      label: `${MES_CORTO[m]} ${String(yr).slice(2)}`,
      wholesale: v,
      retail: roundCop(v * ratio),
      seasonalAvgWholesale: mismos.length > 1 ? Math.round(mismos.reduce((a, b) => a + b, 0) / mismos.length) : media,
    };
  });
}
const tendToPct = (t: string) => (t.startsWith('+') ? 1 : t.startsWith('-') ? -1 : 0) * t.length;


const MONTH_LABELS = [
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

function roundCop(value: number): number {
  return Math.max(500, Math.round(value / 10) * 10);
}

function buildDailyHistory(
  baseWholesale: number,
  baseRetail: number,
  seasonalAvg: number,
  seed: number,
  trend30dPct: number
): HistoricalPoint[] {
  const points: HistoricalPoint[] = [];
  const startWholesale = baseWholesale / (1 + trend30dPct / 100);
  const startRetail = baseRetail / (1 + (trend30dPct * 0.72) / 100);
  const today = new Date('2026-11-28T12:00:00Z');

  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - i);
    const progress = (29 - i) / 29;
    const wave =
      Math.sin((i + seed * 3) * 0.55) * 0.018 +
      Math.cos((i + seed) * 1.1) * 0.009;
    const w =
      i === 0
        ? baseWholesale
        : roundCop(
            startWholesale +
              (baseWholesale - startWholesale) * progress +
              baseWholesale * wave
          );
    const r =
      i === 0
        ? baseRetail
        : roundCop(
            startRetail +
              (baseRetail - startRetail) * progress +
              baseRetail * wave * 0.65
          );

    const dayNum = String(d.getUTCDate()).padStart(2, '0');
    const mon = MONTH_LABELS[d.getUTCMonth()];
    points.push({
      date: d.toISOString().slice(0, 10),
      label: `${dayNum} ${mon}`,
      wholesale: Math.max(500, w),
      retail: Math.max(800, r),
      seasonalAvgWholesale: roundCop(
        seasonalAvg * (1 + Math.sin(i * 0.25) * 0.015)
      ),
    });
  }
  return points;
}

function buildMonthlyHistory(
  currentWholesale: number,
  currentRetail: number,
  monthlyCalendar: MonthStage[],
  spreadRatio: number,
  seed: number
): HistoricalPoint[] {
  const points: HistoricalPoint[] = [];
  const endYear = 2026;
  const endMonth = 10; // Noviembre (0-based)

  const stageMultiplier: Record<MonthStage, number> = {
    pico: 0.84,
    cosecha: 0.94,
    siembra: 1.12,
    reposo: 1.24,
    sindato: 1,
  };

  const currentStageFactor = stageMultiplier[monthlyCalendar[endMonth]];
  const baseAnnualWholesale = currentWholesale / currentStageFactor;

  for (let idx = 35; idx >= 0; idx--) {
    const totalMonths = endYear * 12 + endMonth - idx;
    const yr = Math.floor(totalMonths / 12);
    const m = totalMonths % 12;
    const stage = monthlyCalendar[m];
    const yearInflation = 1 - idx * 0.0032;
    const noise = Math.sin((idx + seed * 2) * 0.9) * 0.045;

    const avgSeasonal = roundCop(
      baseAnnualWholesale * stageMultiplier[stage] * yearInflation
    );
    const w =
      idx === 0 ? currentWholesale : roundCop(avgSeasonal * (1 + noise));
    const r =
      idx === 0
        ? currentRetail
        : roundCop(w * spreadRatio * (1 + Math.cos(idx * 0.6) * 0.025));

    points.push({
      date: `${yr}-${String(m + 1).padStart(2, '0')}-01`,
      label: `${MONTH_LABELS[m]} ${String(yr).slice(2)}`,
      wholesale: Math.max(500, w),
      retail: Math.max(800, r),
      seasonalAvgWholesale: avgSeasonal,
    });
  }
  return points;
}

const PRODUCT_EXTRA_DATA: Record<
  string,
  { individualUnit: IndividualUnitSpec | null; nutrition: NutritionalInfo }
> = {
  'aguacate-hass': {
    individualUnit: { label: '1 aguacate (~195 g)', avgGrams: 195 },
    nutrition: {
      servingBasis: 'Por 100 g de pulpa comestible',
      caloriesKcal: 160,
      proteinG: 2.0,
      carbsG: 8.5,
      fiberG: 6.7,
      fatG: 14.7,
      highlightNutrients: [
        { name: 'Potasio', amount: '485 mg' },
        { name: 'Grasa monoinsat.', amount: '9.8 g' },
        { name: 'Ácido fólico', amount: '81 µg' },
        { name: 'Vitamina E', amount: '2.1 mg' },
      ],
      nutritionalSummary:
        'Rico en ácidos grasos monoinsaturados cardiosaludables, fibra soluble y potasio; excelente fuente de energía limpia.',
    },
  },
  'tomate-chonto': {
    individualUnit: { label: '1 tomate (~115 g)', avgGrams: 115 },
    nutrition: {
      servingBasis: 'Por 100 g de porción comestible',
      caloriesKcal: 18,
      proteinG: 0.9,
      carbsG: 3.9,
      fiberG: 1.2,
      fatG: 0.2,
      highlightNutrients: [
        { name: 'Licopeno', amount: '2.6 mg' },
        { name: 'Vitamina C', amount: '13.7 mg' },
        { name: 'Potasio', amount: '237 mg' },
        { name: 'Vitamina A', amount: '42 µg' },
      ],
      nutritionalSummary:
        'Muy bajo en calorías y alto en antioxidantes como el licopeno, cuya absorción mejora al cocinarse en guisos con aceite.',
    },
  },
  'fresa-nacional': {
    individualUnit: null,
    nutrition: {
      servingBasis: 'Por 100 g de fruta fresca',
      caloriesKcal: 32,
      proteinG: 0.7,
      carbsG: 7.7,
      fiberG: 2.0,
      fatG: 0.3,
      highlightNutrients: [
        { name: 'Vitamina C', amount: '58.8 mg' },
        { name: 'Manganeso', amount: '0.39 mg' },
        { name: 'Ácido fólico', amount: '24 µg' },
        { name: 'Antocianinas', amount: 'Altas' },
      ],
      nutritionalSummary:
        'Aporte sobresaliente de vitamina C y polifenoles antioxidantes con bajo índice glucémico.',
    },
  },
  'mango-tommy': {
    individualUnit: { label: '1 mango (~410 g)', avgGrams: 410 },
    nutrition: {
      servingBasis: 'Por 100 g de pulpa comestible',
      caloriesKcal: 60,
      proteinG: 0.8,
      carbsG: 15.0,
      fiberG: 1.6,
      fatG: 0.4,
      highlightNutrients: [
        { name: 'Vitamina C', amount: '36.4 mg' },
        { name: 'Vitamina A', amount: '54 µg' },
        { name: 'Potasio', amount: '168 mg' },
        { name: 'Folato', amount: '43 µg' },
      ],
      nutritionalSummary:
        'Fuente natural de betacarotenos, vitamina C y enzimas digestivas; ideal como fruta fresca energizante.',
    },
  },
  'limon-tahiti': {
    individualUnit: { label: '1 limón (~95 g)', avgGrams: 95 },
    nutrition: {
      servingBasis: 'Por 100 g de pulpa y jugo',
      caloriesKcal: 30,
      proteinG: 0.7,
      carbsG: 10.5,
      fiberG: 2.8,
      fatG: 0.2,
      highlightNutrients: [
        { name: 'Vitamina C', amount: '29.1 mg' },
        { name: 'Ácido cítrico', amount: '6.0 g' },
        { name: 'Potasio', amount: '102 mg' },
        { name: 'Flavonoides', amount: 'Presentes' },
      ],
      nutritionalSummary:
        'Aporta vitamina C y ácido cítrico que favorecen la absorción de hierro vegetal en las comidas.',
    },
  },
  'naranja-valencia': {
    individualUnit: { label: '1 naranja (~185 g)', avgGrams: 185 },
    nutrition: {
      servingBasis: 'Por 100 g de pulpa comestible',
      caloriesKcal: 47,
      proteinG: 0.9,
      carbsG: 11.8,
      fiberG: 2.4,
      fatG: 0.1,
      highlightNutrients: [
        { name: 'Vitamina C', amount: '53.2 mg' },
        { name: 'Potasio', amount: '181 mg' },
        { name: 'Calcio', amount: '40 mg' },
        { name: 'Tiamina (B1)', amount: '0.09 mg' },
      ],
      nutritionalSummary:
        'Cubre casi todo el requerimiento diario de vitamina C por unidad y aporta fibra cítrica al consumirse entera.',
    },
  },
  'mandarina-arrayana': {
    individualUnit: { label: '1 mandarina (~130 g)', avgGrams: 130 },
    nutrition: {
      servingBasis: 'Por 100 g de gajos comestibles',
      caloriesKcal: 53,
      proteinG: 0.8,
      carbsG: 13.3,
      fiberG: 1.8,
      fatG: 0.3,
      highlightNutrients: [
        { name: 'Vitamina C', amount: '26.7 mg' },
        { name: 'Beta-caroteno', amount: '155 µg' },
        { name: 'Potasio', amount: '166 mg' },
        { name: 'Vitamina A', amount: '34 µg' },
      ],
      nutritionalSummary:
        'Ligera, hidratante y rica en vitamina C y carotenoides; ideal para consumo directo en niños y adultos.',
    },
  },
  'platano-harton': {
    individualUnit: { label: '1 plátano (~370 g)', avgGrams: 370 },
    nutrition: {
      servingBasis: 'Por 100 g de pulpa cruda',
      caloriesKcal: 122,
      proteinG: 1.3,
      carbsG: 31.9,
      fiberG: 2.3,
      fatG: 0.4,
      highlightNutrients: [
        { name: 'Potasio', amount: '499 mg' },
        { name: 'Vitamina B6', amount: '0.30 mg' },
        { name: 'Vitamina C', amount: '18.4 mg' },
        { name: 'Magnesio', amount: '37 mg' },
      ],
      nutritionalSummary:
        'Excelente fuente de carbohidratos complejos, almidón resistente en estado verde y alto contenido de potasio.',
    },
  },
  'lulo-castilla': {
    individualUnit: { label: '1 lulo (~78 g)', avgGrams: 78 },
    nutrition: {
      servingBasis: 'Por 100 g de pulpa comestible',
      caloriesKcal: 25,
      proteinG: 0.6,
      carbsG: 5.9,
      fiberG: 1.1,
      fatG: 0.2,
      highlightNutrients: [
        { name: 'Vitamina C', amount: '31.2 mg' },
        { name: 'Potasio', amount: '200 mg' },
        { name: 'Vitamina A', amount: '35 µg' },
        { name: 'Fósforo', amount: '14 mg' },
      ],
      nutritionalSummary:
        'Fruta andina muy baja en calorías, refrescante y rica en vitamina C y antioxidantes naturales.',
    },
  },
  'maracuya-huilense': {
    individualUnit: { label: '1 maracuyá (~130 g)', avgGrams: 130 },
    nutrition: {
      servingBasis: 'Por 100 g de pulpa con semilla',
      caloriesKcal: 97,
      proteinG: 2.2,
      carbsG: 23.4,
      fiberG: 10.4,
      fatG: 0.7,
      highlightNutrients: [
        { name: 'Fibra dietaria', amount: '10.4 g' },
        { name: 'Potasio', amount: '348 mg' },
        { name: 'Vitamina C', amount: '30.0 mg' },
        { name: 'Vitamina A', amount: '64 µg' },
      ],
      nutritionalSummary:
        'Destaca por su altísimo contenido de fibra (al consumir semilla), potasio y compuestos antioxidantes.',
    },
  },
  'pina-oro-miel': {
    individualUnit: { label: '1 piña (~1.8 kg)', avgGrams: 1800 },
    nutrition: {
      servingBasis: 'Por 100 g de pulpa fresca',
      caloriesKcal: 50,
      proteinG: 0.5,
      carbsG: 13.1,
      fiberG: 1.4,
      fatG: 0.1,
      highlightNutrients: [
        { name: 'Vitamina C', amount: '47.8 mg' },
        { name: 'Manganeso', amount: '0.93 mg' },
        { name: 'Potasio', amount: '109 mg' },
        { name: 'Bromelina', amount: 'Enzima activa' },
      ],
      nutritionalSummary:
        'Contiene bromelina natural que facilita la digestión proteica, junto con un alto aporte de vitamina C y manganeso.',
    },
  },
  'banano-uraba': {
    individualUnit: { label: '1 banano (~160 g)', avgGrams: 160 },
    nutrition: {
      servingBasis: 'Por 100 g de pulpa madura',
      caloriesKcal: 89,
      proteinG: 1.1,
      carbsG: 22.8,
      fiberG: 2.6,
      fatG: 0.3,
      highlightNutrients: [
        { name: 'Potasio', amount: '358 mg' },
        { name: 'Vitamina B6', amount: '0.37 mg' },
        { name: 'Manganeso', amount: '0.27 mg' },
        { name: 'Vitamina C', amount: '8.7 mg' },
      ],
      nutritionalSummary:
        'Energía rápida y sostenida con alto aporte de potasio y vitamina B6 para recuperación muscular.',
    },
  },
  'cebolla-cabezona': {
    individualUnit: { label: '1 cebolla (~160 g)', avgGrams: 160 },
    nutrition: {
      servingBasis: 'Por 100 g de bulbo crudo',
      caloriesKcal: 40,
      proteinG: 1.1,
      carbsG: 9.3,
      fiberG: 1.7,
      fatG: 0.1,
      highlightNutrients: [
        { name: 'Quercetina', amount: '22 mg' },
        { name: 'Potasio', amount: '146 mg' },
        { name: 'Vitamina C', amount: '7.4 mg' },
        { name: 'Vitamina B6', amount: '0.12 mg' },
      ],
      nutritionalSummary:
        'Aporta fructooligosacáridos prebióticos y flavonoides como la quercetina, beneficiosos para la flora intestinal.',
    },
  },
  'cebolla-junca': {
    individualUnit: { label: '1 atado (~250 g)', avgGrams: 250 },
    nutrition: {
      servingBasis: 'Por 100 g de tallo y hoja fresca',
      caloriesKcal: 32,
      proteinG: 1.8,
      carbsG: 7.3,
      fiberG: 2.6,
      fatG: 0.2,
      highlightNutrients: [
        { name: 'Vitamina K', amount: '207 µg' },
        { name: 'Potasio', amount: '276 mg' },
        { name: 'Ácido fólico', amount: '64 µg' },
        { name: 'Vitamina C', amount: '18.8 mg' },
      ],
      nutritionalSummary:
        'Excelente fuente de vitamina K, folato y compuestos azufrados aromáticos con muy bajo aporte calórico.',
    },
  },
  'zanahoria-chantenay': {
    individualUnit: { label: '1 zanahoria (~140 g)', avgGrams: 140 },
    nutrition: {
      servingBasis: 'Por 100 g de raíz fresca',
      caloriesKcal: 41,
      proteinG: 0.9,
      carbsG: 9.6,
      fiberG: 2.8,
      fatG: 0.2,
      highlightNutrients: [
        { name: 'Vitamina A', amount: '835 µg' },
        { name: 'Beta-caroteno', amount: '8.28 mg' },
        { name: 'Potasio', amount: '320 mg' },
        { name: 'Vitamina K', amount: '13.2 µg' },
      ],
      nutritionalSummary:
        'Una de las fuentes más concentradas de provitamina A (betacaroteno) para salud visual e inmunológica.',
    },
  },
  'pimenton-rojo': {
    individualUnit: { label: '1 pimentón (~210 g)', avgGrams: 210 },
    nutrition: {
      servingBasis: 'Por 100 g de porción comestible',
      caloriesKcal: 31,
      proteinG: 1.0,
      carbsG: 6.0,
      fiberG: 2.1,
      fatG: 0.3,
      highlightNutrients: [
        { name: 'Vitamina C', amount: '127.7 mg' },
        { name: 'Vitamina A', amount: '157 µg' },
        { name: 'Vitamina B6', amount: '0.29 mg' },
        { name: 'Potasio', amount: '211 mg' },
      ],
      nutritionalSummary:
        'Supera ampliamente a los cítricos en vitamina C por cada 100 g y aporta carotenoides protectores.',
    },
  },
  'papa-pastusa': {
    individualUnit: { label: '1 papa (~140 g)', avgGrams: 140 },
    nutrition: {
      servingBasis: 'Por 100 g de tubérculo crudo con piel',
      caloriesKcal: 77,
      proteinG: 2.0,
      carbsG: 17.5,
      fiberG: 2.2,
      fatG: 0.1,
      highlightNutrients: [
        { name: 'Potasio', amount: '421 mg' },
        { name: 'Vitamina C', amount: '19.7 mg' },
        { name: 'Vitamina B6', amount: '0.30 mg' },
        { name: 'Hierro', amount: '0.8 mg' },
      ],
      nutritionalSummary:
        'Base energética andina libre de grasa con elevado aporte de potasio y vitamina B6; mayor fibra si se cocina con cáscara.',
    },
  },
  'papa-criolla': {
    individualUnit: { label: '1 papa criolla (~45 g)', avgGrams: 45 },
    nutrition: {
      servingBasis: 'Por 100 g de tubérculo fresco',
      caloriesKcal: 82,
      proteinG: 2.1,
      carbsG: 18.4,
      fiberG: 2.0,
      fatG: 0.2,
      highlightNutrients: [
        { name: 'Potasio', amount: '410 mg' },
        { name: 'Carotenoides', amount: '1.2 mg' },
        { name: 'Vitamina C', amount: '16.5 mg' },
        { name: 'Fósforo', amount: '56 mg' },
      ],
      nutritionalSummary:
        'Su característico color amarillo intenso aporta luteína y zeaxantina antioxidantes, además de potasio y energía.',
    },
  },
  'yuca-llanera': {
    individualUnit: { label: '1 yuca (~550 g)', avgGrams: 550 },
    nutrition: {
      servingBasis: 'Por 100 g de raíz pelada cruda',
      caloriesKcal: 160,
      proteinG: 1.4,
      carbsG: 38.1,
      fiberG: 1.8,
      fatG: 0.3,
      highlightNutrients: [
        { name: 'Potasio', amount: '271 mg' },
        { name: 'Vitamina C', amount: '20.6 mg' },
        { name: 'Ácido fólico', amount: '27 µg' },
        { name: 'Manganeso', amount: '0.38 mg' },
      ],
      nutritionalSummary:
        'Tubérculo naturalmente libre de gluten de alta densidad energética; ideal como fuente de carbohidratos complejos.',
    },
  },
  'frijol-cargamanto': {
    individualUnit: null,
    nutrition: {
      servingBasis: 'Por 100 g de grano seco crudo',
      caloriesKcal: 333,
      proteinG: 22.8,
      carbsG: 60.0,
      fiberG: 15.2,
      fatG: 1.1,
      highlightNutrients: [
        { name: 'Hierro', amount: '6.7 mg' },
        { name: 'Ácido fólico', amount: '394 µg' },
        { name: 'Potasio', amount: '1.359 mg' },
        { name: 'Magnesio', amount: '140 mg' },
      ],
      nutritionalSummary:
        'Proteína vegetal de alto valor nutricional al combinarse con arroz; aporta fibra soluble, hierro y folato.',
    },
  },
  'arroz-blanco': {
    individualUnit: null,
    nutrition: {
      servingBasis: 'Por 100 g de grano seco crudo',
      caloriesKcal: 365,
      proteinG: 7.1,
      carbsG: 80.0,
      fiberG: 1.3,
      fatG: 0.7,
      highlightNutrients: [
        { name: 'Manganeso', amount: '1.09 mg' },
        { name: 'Selenio', amount: '15.1 µg' },
        { name: 'Magnesio', amount: '25 mg' },
        { name: 'Tiamina (B1)', amount: '0.07 mg' },
      ],
      nutritionalSummary:
        'Cereal de fácil digestión libre de gluten; fuente principal de energía diaria en la canasta familiar colombiana.',
    },
  },
  'maiz-amarillo': {
    individualUnit: null,
    nutrition: {
      servingBasis: 'Por 100 g de grano trillado seco',
      caloriesKcal: 365,
      proteinG: 9.4,
      carbsG: 74.3,
      fiberG: 7.3,
      fatG: 4.7,
      highlightNutrients: [
        { name: 'Magnesio', amount: '127 mg' },
        { name: 'Fósforo', amount: '210 mg' },
        { name: 'Potasio', amount: '287 mg' },
        { name: 'Luteína', amount: 'Presente' },
      ],
      nutritionalSummary:
        'Aporta fibra, minerales y carotenoides naturales de grano entero para preparaciones tradicionales.',
    },
  },
  'guayaba-pera': {
    individualUnit: { label: '1 guayaba (~155 g)', avgGrams: 155 },
    nutrition: {
      servingBasis: 'Por 100 g de fruta entera comestible',
      caloriesKcal: 68,
      proteinG: 2.6,
      carbsG: 14.3,
      fiberG: 5.4,
      fatG: 1.0,
      highlightNutrients: [
        { name: 'Vitamina C', amount: '228.3 mg' },
        { name: 'Potasio', amount: '417 mg' },
        { name: 'Licopeno', amount: '5.2 mg' },
        { name: 'Fibra dietaria', amount: '5.4 g' },
      ],
      nutritionalSummary:
        'Campeona en vitamina C (casi 4 veces más que la naranja por 100 g) y rica en fibra soluble y licopeno.',
    },
  },
  'papaya-maradol': {
    individualUnit: { label: '1 papaya (~1.8 kg)', avgGrams: 1800 },
    nutrition: {
      servingBasis: 'Por 100 g de pulpa madura',
      caloriesKcal: 43,
      proteinG: 0.5,
      carbsG: 10.8,
      fiberG: 1.7,
      fatG: 0.3,
      highlightNutrients: [
        { name: 'Vitamina C', amount: '60.9 mg' },
        { name: 'Licopeno', amount: '1.8 mg' },
        { name: 'Vitamina A', amount: '47 µg' },
        { name: 'Papaína', amount: 'Enzima digestiva' },
      ],
      nutritionalSummary:
        'Ligera, hidratante y digestiva gracias a la papaína natural, con excelente aporte de vitamina C y licopeno.',
    },
  },
  'mora-castilla': {
    individualUnit: null,
    nutrition: {
      servingBasis: 'Por 100 g de fruto fresco',
      caloriesKcal: 43,
      proteinG: 1.4,
      carbsG: 9.6,
      fiberG: 5.3,
      fatG: 0.5,
      highlightNutrients: [
        { name: 'Vitamina C', amount: '21.0 mg' },
        { name: 'Vitamina K', amount: '19.8 µg' },
        { name: 'Manganeso', amount: '0.65 mg' },
        { name: 'Antocianinas', amount: 'Muy altas' },
      ],
      nutritionalSummary:
        'Rica en fibra y pigmentos antociánicos de alto poder antioxidante con bajo contenido calórico.',
    },
  },
  'cilantro-fresco': {
    individualUnit: { label: '1 atado (~250 g)', avgGrams: 250 },
    nutrition: {
      servingBasis: 'Por 100 g de hojas y tallos frescos',
      caloriesKcal: 23,
      proteinG: 2.1,
      carbsG: 3.7,
      fiberG: 2.8,
      fatG: 0.5,
      highlightNutrients: [
        { name: 'Vitamina K', amount: '310 µg' },
        { name: 'Vitamina A', amount: '337 µg' },
        { name: 'Potasio', amount: '521 mg' },
        { name: 'Vitamina C', amount: '27.0 mg' },
      ],
      nutritionalSummary:
        'Hierba aromática rica en vitaminas K y A, potasio y aceites esenciales antioxidantes.',
    },
  },
  'carne-res-lomo': {
    individualUnit: null,
    nutrition: {
      servingBasis: 'Por 100 g de carne magra cruda',
      caloriesKcal: 143,
      proteinG: 21.4,
      carbsG: 0.0,
      fiberG: 0.0,
      fatG: 5.9,
      highlightNutrients: [
        { name: 'Hierro hemínico', amount: '2.4 mg' },
        { name: 'Vitamina B12', amount: '2.1 µg' },
        { name: 'Zinc', amount: '4.5 mg' },
        { name: 'Niacina (B3)', amount: '5.4 mg' },
      ],
      nutritionalSummary:
        'Corte magro de alta densidad proteica con hierro hemínico de máxima absorción, zinc y vitamina B12.',
    },
  },
  'carne-res-corriente': {
    individualUnit: null,
    nutrition: {
      servingBasis: 'Por 100 g de carne cruda (85/15)',
      caloriesKcal: 215,
      proteinG: 18.6,
      carbsG: 0.0,
      fiberG: 0.0,
      fatG: 15.0,
      highlightNutrients: [
        { name: 'Zinc', amount: '4.8 mg' },
        { name: 'Vitamina B12', amount: '2.3 µg' },
        { name: 'Hierro hemínico', amount: '2.2 mg' },
        { name: 'Fósforo', amount: '175 mg' },
      ],
      nutritionalSummary:
        'Proteína completa rica en hierro, zinc y colágeno natural en cortes de cocción lenta.',
    },
  },
  'carne-cerdo': {
    individualUnit: null,
    nutrition: {
      servingBasis: 'Por 100 g de lomo magro crudo',
      caloriesKcal: 143,
      proteinG: 21.1,
      carbsG: 0.0,
      fiberG: 0.0,
      fatG: 5.8,
      highlightNutrients: [
        { name: 'Tiamina (B1)', amount: '0.90 mg' },
        { name: 'Fósforo', amount: '215 mg' },
        { name: 'Vitamina B6', amount: '0.54 mg' },
        { name: 'Zinc', amount: '2.4 mg' },
      ],
      nutritionalSummary:
        'El lomo y la pierna magra presentan bajo contenido graso y destacan como excelente fuente de tiamina (vitamina B1).',
    },
  },
  'pollo-entero': {
    individualUnit: { label: '1 pollo (~1.9 kg)', avgGrams: 1900 },
    nutrition: {
      servingBasis: 'Por 100 g promedio con piel (crudo)',
      caloriesKcal: 215,
      proteinG: 18.6,
      carbsG: 0.0,
      fiberG: 0.0,
      fatG: 15.1,
      highlightNutrients: [
        { name: 'Niacina (B3)', amount: '6.8 mg' },
        { name: 'Selenio', amount: '14.7 µg' },
        { name: 'Fósforo', amount: '155 mg' },
        { name: 'Vitamina B6', amount: '0.35 mg' },
      ],
      nutritionalSummary:
        'Proteína versátil de alta digestibilidad y buen aporte de vitaminas del complejo B; retirar la piel reduce 50% la grasa.',
    },
  },
  'pechuga-pollo': {
    individualUnit: { label: '1 pechuga (~650 g)', avgGrams: 650 },
    nutrition: {
      servingBasis: 'Por 100 g de filete sin piel (crudo)',
      caloriesKcal: 120,
      proteinG: 22.5,
      carbsG: 0.0,
      fiberG: 0.0,
      fatG: 2.6,
      highlightNutrients: [
        { name: 'Niacina (B3)', amount: '9.6 mg' },
        { name: 'Selenio', amount: '22.8 µg' },
        { name: 'Vitamina B6', amount: '0.56 mg' },
        { name: 'Fósforo', amount: '213 mg' },
      ],
      nutritionalSummary:
        'Una de las proteínas animales más magras disponibles: 22.5 g de proteína de alto valor biológico con mínimo contenido graso.',
    },
  },
  'tilapia-roja': {
    individualUnit: { label: '1 mojarra (~475 g)', avgGrams: 475 },
    nutrition: {
      servingBasis: 'Por 100 g de filete crudo',
      caloriesKcal: 96,
      proteinG: 20.1,
      carbsG: 0.0,
      fiberG: 0.0,
      fatG: 1.7,
      highlightNutrients: [
        { name: 'Selenio', amount: '41.8 µg' },
        { name: 'Potasio', amount: '302 mg' },
        { name: 'Vitamina B12', amount: '1.6 µg' },
        { name: 'Fósforo', amount: '170 mg' },
      ],
      nutritionalSummary:
        'Pescado blanco muy magro y ligero, rico en proteínas de rápida asimilación, selenio y vitamina B12.',
    },
  },
  'trucha-arcoiris': {
    individualUnit: { label: '1 trucha (~350 g)', avgGrams: 350 },
    nutrition: {
      servingBasis: 'Por 100 g de filete crudo',
      caloriesKcal: 141,
      proteinG: 20.5,
      carbsG: 0.0,
      fiberG: 0.0,
      fatG: 6.2,
      highlightNutrients: [
        { name: 'Omega-3', amount: '1.15 g' },
        { name: 'Vitamina B12', amount: '4.3 µg' },
        { name: 'Vitamina D', amount: '15.9 µg' },
        { name: 'Selenio', amount: '12.6 µg' },
      ],
      nutritionalSummary:
        'Pescado azul de agua fría rico en ácidos grasos Omega-3 (EPA y DHA), vitamina D y vitamina B12.',
    },
  },
  'cachama-blanca': {
    individualUnit: { label: '1 cachama (~650 g)', avgGrams: 650 },
    nutrition: {
      servingBasis: 'Por 100 g de filete crudo',
      caloriesKcal: 124,
      proteinG: 18.4,
      carbsG: 0.0,
      fiberG: 0.0,
      fatG: 5.1,
      highlightNutrients: [
        { name: 'Potasio', amount: '290 mg' },
        { name: 'Fósforo', amount: '195 mg' },
        { name: 'Selenio', amount: '24.0 µg' },
        { name: 'Grasas insat.', amount: '3.6 g' },
      ],
      nutritionalSummary:
        'Pescado dulceacuícola de excelente perfil proteico y grasas mayormente insaturadas saludables.',
    },
  },
  'bagre-rayado': {
    individualUnit: null,
    nutrition: {
      servingBasis: 'Por 100 g de posta cruda',
      caloriesKcal: 119,
      proteinG: 18.2,
      carbsG: 0.0,
      fiberG: 0.0,
      fatG: 4.6,
      highlightNutrients: [
        { name: 'Vitamina B12', amount: '2.4 µg' },
        { name: 'Potasio', amount: '325 mg' },
        { name: 'Fósforo', amount: '205 mg' },
        { name: 'Selenio', amount: '19.5 µg' },
      ],
      nutritionalSummary:
        'Carne blanca firme sin espinas finas, alta en proteína, fósforo, potasio y vitamina B12.',
    },
  },
  'lechuga-batavia': {
    individualUnit: { label: '1 lechuga (~420 g)', avgGrams: 420 },
    nutrition: {
      servingBasis: 'Por 100 g de hojas frescas',
      caloriesKcal: 14,
      proteinG: 0.9,
      carbsG: 2.9,
      fiberG: 1.3,
      fatG: 0.1,
      highlightNutrients: [
        { name: 'Vitamina K', amount: '24.1 µg' },
        { name: 'Vitamina A', amount: '25 µg' },
        { name: 'Ácido fólico', amount: '29 µg' },
        { name: 'Potasio', amount: '141 mg' },
      ],
      nutritionalSummary:
        'Muy hidratante y ultraligera (95% agua), aporta fibra fresca, folato y vitamina K para ensaladas diarias.',
    },
  },
  'brocoli-fresco': {
    individualUnit: { label: '1 cabeza (~450 g)', avgGrams: 450 },
    nutrition: {
      servingBasis: 'Por 100 g de floretes crudos',
      caloriesKcal: 34,
      proteinG: 2.8,
      carbsG: 6.6,
      fiberG: 2.6,
      fatG: 0.4,
      highlightNutrients: [
        { name: 'Vitamina C', amount: '89.2 mg' },
        { name: 'Vitamina K', amount: '101.6 µg' },
        { name: 'Ácido fólico', amount: '63 µg' },
        { name: 'Sulforafano', amount: 'Fitonutriente activo' },
      ],
      nutritionalSummary:
        'Crucífera de altísima densidad nutricional: supera la naranja en vitamina C y aporta fibra, folato y vitamina K.',
    },
  },
  'ahuyama-zapallo': {
    individualUnit: { label: '1 ahuyama (~2.5 kg)', avgGrams: 2500 },
    nutrition: {
      servingBasis: 'Por 100 g de pulpa cruda',
      caloriesKcal: 26,
      proteinG: 1.0,
      carbsG: 6.5,
      fiberG: 0.5,
      fatG: 0.1,
      highlightNutrients: [
        { name: 'Vitamina A', amount: '426 µg' },
        { name: 'Beta-caroteno', amount: '3.10 mg' },
        { name: 'Potasio', amount: '340 mg' },
        { name: 'Vitamina C', amount: '9.0 mg' },
      ],
      nutritionalSummary:
        'Muy baja en calorías y excelente fuente de betacarotenos y potasio; ideal en cremas, sancochos y purés.',
    },
  },
  'granadilla-huila': {
    individualUnit: { label: '1 granadilla (~115 g)', avgGrams: 115 },
    nutrition: {
      servingBasis: 'Por 100 g de pulpa con semilla',
      caloriesKcal: 97,
      proteinG: 2.2,
      carbsG: 23.4,
      fiberG: 10.4,
      fatG: 0.7,
      highlightNutrients: [
        { name: 'Fibra dietaria', amount: '10.4 g' },
        { name: 'Potasio', amount: '348 mg' },
        { name: 'Vitamina C', amount: '30.0 mg' },
        { name: 'Fósforo', amount: '68 mg' },
      ],
      nutritionalSummary:
        'Fruta dulce suave de fácil digestión con alto aporte de fibra, potasio y vitaminas antioxidantes.',
    },
  },
  'uchuva-exportacion': {
    individualUnit: null,
    nutrition: {
      servingBasis: 'Por 100 g de fruto fresco sin cáliz',
      caloriesKcal: 53,
      proteinG: 1.9,
      carbsG: 11.2,
      fiberG: 4.9,
      fatG: 0.7,
      highlightNutrients: [
        { name: 'Vitamina C', amount: '11.0 mg' },
        { name: 'Vitamina A', amount: '36 µg' },
        { name: 'Fósforo', amount: '40 mg' },
        { name: 'Polifenoles', amount: 'Altos' },
      ],
      nutritionalSummary:
        'Baya andina rica en fibra dietaria, carotenoides y compuestos antioxidantes con bajo aporte calórico.',
    },
  },
  'arracacha-amarilla': {
    individualUnit: { label: '1 raíz (~320 g)', avgGrams: 320 },
    nutrition: {
      servingBasis: 'Por 100 g de raíz cocida/pelada',
      caloriesKcal: 100,
      proteinG: 1.0,
      carbsG: 24.1,
      fiberG: 1.6,
      fatG: 0.2,
      highlightNutrients: [
        { name: 'Calcio', amount: '29 mg' },
        { name: 'Fósforo', amount: '55 mg' },
        { name: 'Vitamina C', amount: '23.0 mg' },
        { name: 'Beta-caroteno', amount: 'Presente' },
      ],
      nutritionalSummary:
        'Tubérculo andino de almidón muy fino y altísima digestibilidad, tradicional en ajiacos, sancochos y alimentación infantil.',
    },
  },
  'lenteja-importada': {
    individualUnit: null,
    nutrition: {
      servingBasis: 'Por 100 g de grano seco crudo',
      caloriesKcal: 352,
      proteinG: 24.6,
      carbsG: 63.4,
      fiberG: 10.7,
      fatG: 1.1,
      highlightNutrients: [
        { name: 'Hierro', amount: '6.5 mg' },
        { name: 'Ácido fólico', amount: '479 µg' },
        { name: 'Potasio', amount: '677 mg' },
        { name: 'Magnesio', amount: '47 mg' },
      ],
      nutritionalSummary:
        'Leguminosa de cocción rápida sin remojo previo, altísima en proteína vegetal, hierro no hemínico, folato y fibra.',
    },
  },
  'arveja-verde': {
    individualUnit: null,
    nutrition: {
      servingBasis: 'Por 100 g de grano verde fresco',
      caloriesKcal: 81,
      proteinG: 5.4,
      carbsG: 14.5,
      fiberG: 5.7,
      fatG: 0.4,
      highlightNutrients: [
        { name: 'Vitamina C', amount: '40.0 mg' },
        { name: 'Ácido fólico', amount: '65 µg' },
        { name: 'Vitamina K', amount: '24.8 µg' },
        { name: 'Luteína', amount: '2.5 mg' },
      ],
      nutritionalSummary:
        'Aporta proteína vegetal fresca, fibra saciante y vitamina C, con excelente perfil glucémico.',
    },
  },
  'pernil-pollo': {
    individualUnit: { label: '1 pernil (~340 g)', avgGrams: 340 },
    nutrition: {
      servingBasis: 'Por 100 g con piel (crudo)',
      caloriesKcal: 185,
      proteinG: 17.8,
      carbsG: 0.0,
      fiberG: 0.0,
      fatG: 12.2,
      highlightNutrients: [
        { name: 'Zinc', amount: '1.8 mg' },
        { name: 'Niacina (B3)', amount: '5.5 mg' },
        { name: 'Hierro', amount: '1.0 mg' },
        { name: 'Fósforo', amount: '158 mg' },
      ],
      nutritionalSummary:
        'Corte económico muy jugoso rico en proteína completa, zinc y vitaminas del complejo B.',
    },
  },
  'robalo-fresco': {
    individualUnit: null,
    nutrition: {
      servingBasis: 'Por 100 g de filete crudo',
      caloriesKcal: 97,
      proteinG: 18.4,
      carbsG: 0.0,
      fiberG: 0.0,
      fatG: 2.0,
      highlightNutrients: [
        { name: 'Selenio', amount: '36.5 µg' },
        { name: 'Vitamina B12', amount: '1.9 µg' },
        { name: 'Potasio', amount: '335 mg' },
        { name: 'Omega-3', amount: '0.45 g' },
      ],
      nutritionalSummary:
        'Pescado marino blanco de altísima pureza proteica, muy bajo en grasa total y rico en selenio y vitamina B12.',
    },
  },
  ...EXTRA_PRODUCT_DATA,
};

interface RegionHubMeta {
  regionId: ColombiaRegionId;
  city: string;
  marketName: string;
  department: string;
  originKeywords: string[];
  baseLogisticsBias: number;
  retailSpreadAdjust: number;
}

const COLOMBIA_REGION_HUBS: RegionHubMeta[] = [
  {
    regionId: 'bogota',
    city: 'Bogotá D.C.',
    marketName: 'Corabastos',
    department: 'Cundinamarca',
    originKeywords: [
      'cundinamarca',
      'sabana',
      'boyacá',
      'boyaca',
      'meta',
      'llanos',
      'fusagasugá',
      'zipaquirá',
      'ventaquemada',
      'samacá',
      'aquitania',
      'tota',
      'cáqueza',
      'chía',
    ],
    baseLogisticsBias: -0.015,
    retailSpreadAdjust: 1.02,
  },
  {
    regionId: 'medellin',
    city: 'Medellín',
    marketName: 'Central Mayorista',
    department: 'Antioquia',
    originKeywords: [
      'antioquia',
      'urabá',
      'uraba',
      'oriente antioqueño',
      'el peñol',
      'marinilla',
      'sonsón',
      'bajo cauca',
    ],
    baseLogisticsBias: 0.01,
    retailSpreadAdjust: 1.01,
  },
  {
    regionId: 'cali',
    city: 'Cali',
    marketName: 'Cavasa',
    department: 'Valle del Cauca',
    originKeywords: [
      'valle',
      'cauca',
      'nariño',
      'narino',
      'pacífico',
      'pacifico',
      'buenaventura',
      'tumaco',
      'huila',
      'tolima',
    ],
    baseLogisticsBias: 0.005,
    retailSpreadAdjust: 0.985,
  },
  {
    regionId: 'barranquilla',
    city: 'Barranquilla',
    marketName: 'Granabastos',
    department: 'Atlántico',
    originKeywords: [
      'córdoba',
      'cordoba',
      'sucre',
      'bolívar',
      'bolivar',
      'magdalena',
      'atlántico',
      'atlantico',
      'cesar',
      'caribe',
      'santa marta',
      'cartagena',
      'ciénaga',
    ],
    baseLogisticsBias: 0.055,
    retailSpreadAdjust: 0.99,
  },
  {
    regionId: 'bucaramanga',
    city: 'Bucaramanga',
    marketName: 'Centroabastos',
    department: 'Santander',
    originKeywords: [
      'santander',
      'lebrija',
      'magdalena medio',
      'barrancabermeja',
      'ocaña',
    ],
    baseLogisticsBias: 0.0,
    retailSpreadAdjust: 0.975,
  },
  {
    regionId: 'pereira',
    city: 'Pereira',
    marketName: 'Mercasa',
    department: 'Risaralda',
    originKeywords: [
      'quindío',
      'quindio',
      'risaralda',
      'caldas',
      'eje cafetero',
      'tolima',
    ],
    baseLogisticsBias: -0.005,
    retailSpreadAdjust: 0.97,
  },
];

function buildRegionalPrices(def: {
  id: string;
  category: AgriculturalProduct['category'];
  wholesalePrice: number;
  retailPrice: number;
  characteristics: AgriculturalProduct['characteristics'];
  seed: number;
}): RegionalPriceEntry[] {
  const originText = def.characteristics.originRegions
    .join(' ')
    .toLowerCase();
  const baseRatio = Math.max(1.18, def.retailPrice / def.wholesalePrice);

  // Grains & dry staples move in bulk with smaller percentage spreads across cities
  const volatilityScale =
    def.category === 'Granos y Legumbres'
      ? 0.55
      : def.category === 'Carnes y Pollo' || def.category === 'Huevos y Lácteos'
        ? 0.78
        : def.category === 'Pescados'
          ? 1.08
          : 1.0;

  return COLOMBIA_REGION_HUBS.map((hub, idx) => {
    const isOriginHub = hub.originKeywords.some((kw) =>
      originText.includes(kw)
    );
    const deterministicWave =
      Math.sin(def.seed * 1.37 + idx * 2.13) * 0.028 +
      Math.cos(def.seed * 0.71 - idx * 1.41) * 0.014;

    // Origin hubs enjoy direct farm-gate / short-haul supply discounts
    let rawFactor = 1.0 + hub.baseLogisticsBias + deterministicWave;
    if (isOriginHub) {
      rawFactor -= 0.068;
    } else if (hub.regionId === 'barranquilla' && def.category === 'Hortalizas') {
      rawFactor += 0.045;
    } else if (hub.regionId === 'barranquilla' && def.category === 'Tubérculos y Raíces') {
      rawFactor += 0.04;
    }

    // Coastal white/snapper fish (robalo, pargo) are cheaper on Pacific/Caribbean ports than interior
    if (
      (def.id === 'robalo-fresco' || def.id === 'pargo-rojo') &&
      (hub.regionId === 'barranquilla' || hub.regionId === 'cali')
    ) {
      rawFactor -= 0.05;
    }

    const factor = Number(
      Math.max(
        0.86,
        Math.min(1.2, 1 + (rawFactor - 1) * volatilityScale)
      ).toFixed(4)
    );
    const regionalWholesale = roundCop(def.wholesalePrice * factor);
    const regionalRetailRatio = Math.max(
      1.16,
      baseRatio * hub.retailSpreadAdjust
    );
    const regionalRetail = Math.max(
      roundCop(regionalWholesale * 1.15),
      roundCop(regionalWholesale * regionalRetailRatio)
    );

    const supplyLevel: RegionalPriceEntry['supplyLevel'] =
      isOriginHub || factor <= 0.96
        ? 'Alta'
        : factor >= 1.06
          ? 'Baja'
          : 'Media';

    return {
      regionId: hub.regionId,
      city: hub.city,
      marketName: hub.marketName,
      department: hub.department,
      wholesalePrice: regionalWholesale,
      retailPrice: regionalRetail,
      supplyLevel,
      isOriginHub,
      factor,
    };
  });
}

function createInitialProducts(): AgriculturalProduct[] {
  return crearProductosBase().map(aplicarFichaOficial);
}


const SIN_DATO = 'Sin dato';
const MESES_CORTO = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
/**
 * Ficha solo con datos con fuente. El calendario sale de los precios mensuales del SIPSA
 * (meses en que el precio suele estar por debajo o por encima de su promedio), no de un
 * calendario agronómico. Lo que no tiene fuente queda como «Sin dato».
 */
function aplicarFichaOficial(p: AgriculturalProduct): AgriculturalProduct {
  // Precios por año (2023–2024 del microdato SIPSA-P; 2025–2026 de los boletines mensuales).
  // Cada año se normaliza contra su propio promedio para quitar el efecto de la inflación.
  const anios: Record<string, Record<number, number>> = {};
  const sp = SP[p.id];
  if (sp)
    for (const [anio, meses] of Object.entries(sp.anios))
      anios[anio] = Object.fromEntries(Object.entries(meses).map(([m, v]) => [Number(m) - 1, v]));
  if (p.realHistory)
    for (const h of p.monthlyHistory) (anios[h.date.slice(0, 4)] ??= {})[Number(h.date.slice(5, 7)) - 1] = h.wholesale;
  const porMes: number[][] = Array.from({ length: 12 }, () => []);
  for (const meses of Object.values(anios)) {
    const vals = Object.values(meses);
    if (vals.length < 6) continue;
    const media = vals.reduce((a, b) => a + b, 0) / vals.length;
    for (const [m, v] of Object.entries(meses)) porMes[Number(m)].push(v / media);
  }
  const medias = porMes.map((v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN));
  const aniosUsados = Object.entries(anios).filter(([, m]) => Object.keys(m).length >= 6).map(([a]) => a).sort();
  const periodo = aniosUsados.length > 1 ? `${aniosUsados[0]}–${aniosUsados[aniosUsados.length - 1]}` : aniosUsados[0] ?? '';
  const conDato = medias.filter((m) => !Number.isNaN(m));
  let calendario: MonthStage[] = Array(12).fill('sindato');
  let estado: SeasonStatus = 'todo_el_ano';
  let ventana = 'Sin dato de temporada en el SIPSA';
  let sinCalendario = true;
  if (conDato.length >= 10) {
    sinCalendario = false;
    const prom = conDato.reduce((a, b) => a + b, 0) / conDato.length;
    const amplitud = (Math.max(...conDato) - Math.min(...conDato)) / prom;
    if (amplitud < 0.12) {
      calendario = medias.map((m) => (Number.isNaN(m) ? 'sindato' : 'cosecha'));
      ventana = `Precio estable durante el año (SIPSA ${periodo})`;
    } else {
      const orden = medias
        .map((m, i) => [m, i] as const)
        .filter(([m]) => !Number.isNaN(m))
        .sort((a, b) => a[0] - b[0])
        .map(([, i]) => i);
      const q = orden.length / 4;
      orden.forEach((mes, rank) => {
        calendario[mes] = rank < q ? 'pico' : rank < 2 * q ? 'cosecha' : rank < 3 * q ? 'siembra' : 'reposo';
      });
      const baratos = orden.slice(0, 3).sort((a, b) => a - b).map((i) => MESES_CORTO[i]);
      ventana = `Más barato en ${baratos.join(', ')} (SIPSA ${periodo})`;
      const ahora = calendario[10];
      const siguiente = calendario[11];
      estado =
        ahora === 'pico' || ahora === 'cosecha'
          ? 'en_cosecha'
          : siguiente === 'pico' || siguiente === 'cosecha'
            ? 'proxima_cosecha'
            : 'temporada_baja';
    }
  }
  // Corabastos (boletín diario): llena el precio de productos sin dato del SIPSA.
  const cora = CORA[p.id];
  let base = p;
  if (cora && !p.verified && cora.porKg) {
    const k = cora.porKg / p.wholesalePrice;
    base = {
      ...p,
      wholesalePrice: cora.porKg,
      previousWholesalePrice: cora.porKg,
      retailPrice: Math.round((p.retailPrice * k) / 10) * 10,
      previousRetailPrice: Math.round((p.retailPrice * k) / 10) * 10,
      historicalAvgWholesale: cora.porKg,
      verified: true,
      source: 'Corabastos',
      lastUpdated: '2026-11-27T12:00:00-05:00',
    };
  }
  // Historial: si no hay boletín mensual, se usa la serie SIPSA-P 2023–2024 del mismo mercado.
  if (!base.realHistory && sp) {
    const ratio = base.retailPrice / base.wholesalePrice;
    const puntos = Object.entries(sp.anios)
      .flatMap(([anio, meses]) => Object.entries(meses).map(([m, v]) => [`${anio}-${String(m).padStart(2, '0')}`, v] as const))
      .sort(([a], [b]) => a.localeCompare(b));
    base = {
      ...base,
      realHistory: true,
      historyNota: `SIPSA-P mensual, ${sp.mercado}, 2023–2024 · noviembre 2026: precio de esta semana`,
      monthlyHistory: [...puntos, ['2026-11', base.wholesalePrice] as const].map(([k, v], _i, arr) => ({
        date: `${k}-01`,
        label: `${MESES_CORTO[Number(k.slice(5, 7)) - 1]} ${k.slice(2, 4)}`,
        wholesale: v,
        retail: Math.round((v * ratio) / 10) * 10,
        seasonalAvgWholesale: Math.round(
          arr.filter(([k2]) => k2.slice(5, 7) === k.slice(5, 7)).reduce((a, [, x]) => a + x, 0) /
            arr.filter(([k2]) => k2.slice(5, 7) === k.slice(5, 7)).length
        ),
      })),
    };
  }
  return {
    ...base,
    corabastos: cora ?? null,
    tiendas: (TIENDAS_D.productos[p.id] ?? []).map((t) => ({ fecha: TIENDAS_D.fecha, url: TIENDAS_D.url, ...t })),
    sipsaDiario: DIARIO.productos[p.id]
      ? {
          fecha: DIARIO.fecha,
          ciudades: Object.entries(DIARIO.productos[p.id].ciudades)
            .map(([ciudad, v]) => ({ ciudad, precio: v.precio, var: v.var }))
            .sort((a, b) => a.precio - b.precio),
        }
      : null,
    monthlyCalendar: calendario,
    seasonStatus: estado,
    seasonWindow: ventana,
    upcomingEstimate: null,
    supplyVolumeIndex: -1,
    sinCalendario,
    individualUnit: null,
    characteristics: {
      ...p.characteristics,
      botanicalName: '',
      originRegions: ORIGEN_ROWS[p.id] ? ORIGEN_ROWS[p.id].top.map(([d, pct]) => `${d} ${pct} %`) : [],
      origenNota: ORIGEN_ROWS[p.id]
        ? `DANE – SIPSA abastecimiento, ene–sep 2026 · «${ORIGEN_ROWS[p.id].ali}» · ${ORIGEN_ROWS[p.id].t.toLocaleString('es-CO')} t`
        : undefined,
      caliber: SIN_DATO,
      qualityMetrics: [],
      storageTemp: SIN_DATO,
      humidity: SIN_DATO,
      shelfLife: SIN_DATO,
      flavorProfile: SIN_DATO,
      buyerTipWholesale: '',
      buyerTipRetail: '',
    },
  };
}

function crearProductosBase(): AgriculturalProduct[] {
  const nowIso = new Date().toISOString();

  const rawDefs: RawProductDef[] = [
    {
      id: 'aguacate-hass',
      name: 'Aguacate Hass',
      variety: 'Hass Exportación / Primera',
      category: 'Frutas',
      imageUrl: './assets/products/aguacate-hass.svg',
      accentHex: '#15803D',
      wholesalePrice: 5800,
      retailPrice: 9600,
      wholesaleMinUnit: 'Canastilla 10 kg',
      wholesalePackKg: 10,
      retailUnit: 'kg a granel',
      change24hWholesale: -2.4,
      change24hRetail: -1.2,
      change30dWholesale: -11.5,
      change30dRetail: -7.4,
      historicalAvgWholesale: 6850,
      historicalAvgRetail: 10800,
      seasonStatus: 'en_cosecha',
      seasonWindow: 'Oct – Ene (Cosecha principal Antioquia / Eje Cafetero)',
      upcomingEstimate: null,
      supplyVolumeIndex: 89,
      monthlyCalendar: [
        'pico',
        'cosecha',
        'siembra',
        'reposo',
        'cosecha',
        'cosecha',
        'siembra',
        'reposo',
        'cosecha',
        'pico',
        'pico',
        'pico',
      ],
      characteristics: {
        botanicalName: 'Persea americana cv. Hass',
        originRegions: [
          'Sonsón y Urrao, Antioquia',
          'Quindío y Risaralda',
          'Fresno, Tolima',
        ],
        caliber: 'Calibre 18–22 (175–215 g/unidad)',
        qualityMetrics: [
          { label: 'Materia seca', value: '24.5% – 27.5%' },
          { label: 'Contenido de aceite', value: '18.2%' },
          { label: 'Firmeza al corte', value: '16 – 19 lbf' },
          { label: 'Maduración piso', value: '4 – 6 días (20 °C)' },
        ],
        storageTemp: '5.0 °C – 7.0 °C',
        humidity: '85% – 90% HR',
        shelfLife: '14 – 21 días en cadena fría',
        flavorProfile:
          'Pulpa cremosa verde claro, sabor suave a nuez y cáscara rugosa que oscurece al punto de consumo.',
        buyerTipWholesale:
          'Plena cosecha principal en Antioquia y Eje Cafetero; excelente disponibilidad en Corabastos y Central Mayorista de Medellín.',
        buyerTipRetail:
          'Elegir frutos firmes sin golpes en el pedúnculo; el precio al consumidor está 11% por debajo de su promedio anual.',
      },
      seed: 1,
    },
    {
      id: 'tomate-chonto',
      name: 'Tomate Chonto',
      variety: 'Chonto Larga Vida Invernadero',
      category: 'Hortalizas',
      imageUrl: './assets/products/tomate-chonto.svg',
      accentHex: '#DC2626',
      wholesalePrice: 2650,
      retailPrice: 4600,
      wholesaleMinUnit: 'Canastilla 22 kg',
      wholesalePackKg: 22,
      retailUnit: 'kg a granel',
      change24hWholesale: -3.2,
      change24hRetail: -1.6,
      change30dWholesale: -13.8,
      change30dRetail: -9.1,
      historicalAvgWholesale: 3250,
      historicalAvgRetail: 5300,
      seasonStatus: 'en_cosecha',
      seasonWindow: 'Nov – Feb (Alto ingreso de Boyacá y Santander)',
      upcomingEstimate: null,
      supplyVolumeIndex: 86,
      monthlyCalendar: [
        'pico',
        'cosecha',
        'cosecha',
        'siembra',
        'cosecha',
        'cosecha',
        'reposo',
        'siembra',
        'cosecha',
        'cosecha',
        'pico',
        'pico',
      ],
      characteristics: {
        botanicalName: 'Solanum lycopersicum',
        originRegions: [
          'Villa de Leyva y Sutamarchán, Boyacá',
          'San Gil, Santander',
          'Valle del Cauca',
        ],
        caliber: 'Primera / Parejo (100–130 g/unidad)',
        qualityMetrics: [
          { label: 'Grados Brix', value: '4.9° – 5.7°' },
          { label: 'Coloración', value: 'Pintón a Rojo 80%' },
          { label: 'Acidez titulable', value: '0.43%' },
          { label: 'Firmeza pared', value: 'Alta (invernadero)' },
        ],
        storageTemp: '10.0 °C – 12.5 °C',
        humidity: '90% HR',
        shelfLife: '10 – 14 días a temperatura fresca',
        flavorProfile:
          'Pulpa firme y jugosa, ideal para hogao, salsas tradicionales y consumo fresco en mesa.',
        buyerTipWholesale:
          'Alto flujo desde invernaderos de Boyacá hacia Corabastos; seleccionar canastillas en grado pintón para mayor rotación.',
        buyerTipRetail:
          'Conservar fuera de nevera hasta completar maduración para preservar aroma y dulzor natural.',
      },
      seed: 2,
    },
    {
      id: 'fresa-nacional',
      name: 'Fresa Sabana / Oriente',
      variety: 'Albión / Monterrey Primera',
      category: 'Frutas',
      imageUrl: './assets/products/fresa-nacional.svg',
      accentHex: '#BE123C',
      wholesalePrice: 7400,
      retailPrice: 12800,
      wholesaleMinUnit: 'Canastilla 6 kg',
      wholesalePackKg: 6,
      retailUnit: 'bandeja 500 g (equiv. kg)',
      change24hWholesale: -1.8,
      change24hRetail: -0.9,
      change30dWholesale: -16.4,
      change30dRetail: -11.5,
      historicalAvgWholesale: 8900,
      historicalAvgRetail: 14500,
      seasonStatus: 'en_cosecha',
      seasonWindow: 'Nov – Mar (Cosecha activa Sibaté y Marinilla)',
      upcomingEstimate: null,
      supplyVolumeIndex: 90,
      monthlyCalendar: [
        'pico',
        'pico',
        'cosecha',
        'cosecha',
        'siembra',
        'reposo',
        'siembra',
        'cosecha',
        'cosecha',
        'pico',
        'pico',
        'pico',
      ],
      characteristics: {
        botanicalName: 'Fragaria × ananassa',
        originRegions: [
          'Sibaté y Facatativá, Cundinamarca',
          'Marinilla y San Vicente, Antioquia',
          'Cauca',
        ],
        caliber: 'Extra / Jumbo (22–28 g/fruto)',
        qualityMetrics: [
          { label: 'Grados Brix', value: '8.4° – 9.9°' },
          { label: 'Firmeza', value: 'Alta (variedad Albión)' },
          { label: 'Cáliz', value: 'Verde fresco adherido' },
          { label: 'Cadena fría', value: '< 4 °C en despacho' },
        ],
        storageTemp: '1.0 °C – 2.5 °C',
        humidity: '90% – 95% HR',
        shelfLife: '5 – 7 días refrigerada',
        flavorProfile:
          'Fruto rojo intenso de aroma dulce pronunciado gracias a las noches frías de la Sabana y el Oriente antioqueño.',
        buyerTipWholesale:
          'Buen volumen de fin de año en Cundinamarca y Antioquia; exigir pre-enfriamiento rápido en finca.',
        buyerTipRetail:
          'Lavar justo antes de consumir para evitar ablandamiento por humedad.',
      },
      seed: 3,
    },
    {
      id: 'mango-tommy',
      name: 'Mango Tommy / Keitt',
      variety: 'Tommy Atkins / Azúcar Magdalena',
      category: 'Frutas',
      imageUrl: './assets/products/mango-tommy.svg',
      accentHex: '#D97706',
      wholesalePrice: 5200,
      retailPrice: 8900,
      wholesaleMinUnit: 'Canastilla 20 kg',
      wholesalePackKg: 20,
      retailUnit: 'kg a granel',
      change24hWholesale: 1.9,
      change24hRetail: 1.1,
      change30dWholesale: 15.2,
      change30dRetail: 10.8,
      historicalAvgWholesale: 3600,
      historicalAvgRetail: 6400,
      seasonStatus: 'proxima_cosecha',
      seasonWindow: 'Dic – Mar y Jun – Ago (Próximo corte Tolima/Cundinamarca)',
      upcomingEstimate: 'Entrada fuerte de cosecha en ~3 semanas (Diciembre)',
      supplyVolumeIndex: 32,
      monthlyCalendar: [
        'pico',
        'pico',
        'cosecha',
        'siembra',
        'cosecha',
        'pico',
        'pico',
        'cosecha',
        'reposo',
        'siembra',
        'siembra',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Mangifera indica',
        originRegions: [
          'El Espinal y Guamo, Tolima',
          'La Mesa y Anapoima, Cundinamarca',
          'Magdalena',
        ],
        caliber: 'Calibre 10–14 (350–480 g/unidad)',
        qualityMetrics: [
          { label: 'Grados Brix (maduro)', value: '14.5° – 17.5°' },
          { label: 'Rendimiento pulpa', value: '66% – 70%' },
          { label: 'Coloración', value: 'Amarillo con chapa roja' },
          { label: 'Firmeza', value: 'Apto transporte larga distancia' },
        ],
        storageTemp: '12.0 °C – 13.5 °C',
        humidity: '85% – 90% HR',
        shelfLife: '10 – 15 días post-cosecha',
        flavorProfile:
          'Pulpa amarillo dorado jugosa, aroma tropical intenso y balance dulce-ácido característico del valle del Magdalena.',
        buyerTipWholesale:
          'Transición previa a la cosecha de diciembre en Tolima; se esperan caídas de 20–30% al iniciar cortes masivos.',
        buyerTipRetail:
          'Elegir frutos aromáticos en la base que cedan levemente al tacto.',
      },
      seed: 4,
    },
    {
      id: 'limon-tahiti',
      name: 'Limón Tahití',
      variety: 'Tahití Exportación sin semilla',
      category: 'Frutas',
      accentHex: '#65A30D',
      wholesalePrice: 4900,
      retailPrice: 8200,
      wholesaleMinUnit: 'Canastilla 20 kg',
      wholesalePackKg: 20,
      retailUnit: 'kg a granel',
      change24hWholesale: 3.8,
      change24hRetail: 2.5,
      change30dWholesale: 21.0,
      change30dRetail: 16.5,
      historicalAvgWholesale: 3650,
      historicalAvgRetail: 6300,
      seasonStatus: 'temporada_baja',
      seasonWindow: 'May – Oct (Oferta reducida actual por transición de lluvias)',
      upcomingEstimate: 'Normalización progresiva de oferta en Febrero',
      supplyVolumeIndex: 37,
      monthlyCalendar: [
        'reposo',
        'siembra',
        'cosecha',
        'cosecha',
        'pico',
        'pico',
        'pico',
        'cosecha',
        'cosecha',
        'cosecha',
        'reposo',
        'reposo',
      ],
      characteristics: {
        botanicalName: 'Citrus × latifolia',
        originRegions: [
          'Lebrija y Girón, Santander',
          'Espinal, Tolima',
          'Caicedonia, Valle del Cauca',
        ],
        caliber: 'Calibre 175–200 (85–110 g/unidad)',
        qualityMetrics: [
          { label: 'Contenido de jugo', value: '46% – 53%' },
          { label: 'Acidez cítrica', value: '5.8% – 6.4%' },
          { label: 'Color cáscara', value: 'Verde oscuro brillante' },
          { label: 'Semillas', value: 'Ausentes' },
        ],
        storageTemp: '9.0 °C – 10.5 °C',
        humidity: '85% – 90% HR',
        shelfLife: '21 – 28 días en bodega ventilada',
        flavorProfile:
          'Jugo abundante de acidez limpia, piel delgada y sin amargor de semilla.',
        buyerTipWholesale:
          'Menor volumen en Santander por ciclo de floración presiona cotizaciones al alza en Granabastos, Cavasa y Corabastos.',
        buyerTipRetail:
          'Preferir limones pesados para su tamaño y de piel lisa brillante, con mayor rendimiento de jugo.',
      },
      seed: 5,
    },
    {
      id: 'naranja-valencia',
      name: 'Naranja Valencia',
      variety: 'Valencia / Tangelo Mineola',
      category: 'Frutas',
      accentHex: '#EA580C',
      wholesalePrice: 2150,
      retailPrice: 3900,
      wholesaleMinUnit: 'Bulto 40 kg',
      wholesalePackKg: 40,
      retailUnit: 'kg a granel',
      change24hWholesale: -1.5,
      change24hRetail: -0.8,
      change30dWholesale: -12.4,
      change30dRetail: -8.2,
      historicalAvgWholesale: 2600,
      historicalAvgRetail: 4450,
      seasonStatus: 'en_cosecha',
      seasonWindow: 'Oct – Feb (Plena cosecha Eje Cafetero y Valle)',
      upcomingEstimate: null,
      supplyVolumeIndex: 92,
      monthlyCalendar: [
        'pico',
        'cosecha',
        'cosecha',
        'siembra',
        'reposo',
        'cosecha',
        'cosecha',
        'siembra',
        'cosecha',
        'pico',
        'pico',
        'pico',
      ],
      characteristics: {
        botanicalName: 'Citrus × sinensis',
        originRegions: [
          'Caicedonia y Sevilla, Valle',
          'Chinchiná, Caldas',
          'Quindío y Santander',
        ],
        caliber: 'Primera / Jugo (165–205 g)',
        qualityMetrics: [
          { label: 'Rendimiento jugo', value: '50% – 55%' },
          { label: 'Grados Brix', value: '10.6° – 12.1°' },
          { label: 'Índice madurez', value: '11.2 : 1' },
          { label: 'Humedad', value: 'Alta frescura de corte' },
        ],
        storageTemp: '5.0 °C – 8.0 °C',
        humidity: '85% – 90% HR',
        shelfLife: '25 – 35 días',
        flavorProfile:
          'Dulce, jugosa y equilibrada, de alto rendimiento para juguerías y consumo en hogar.',
        buyerTipWholesale:
          'Máxima oferta desde el norte del Valle y Eje Cafetero; costo por bulto en nivel mínimo de temporada.',
        buyerTipRetail:
          'Buscar piezas firmes y pesadas en mano para garantizar mayor cantidad de jugo.',
      },
      seed: 6,
    },
    {
      id: 'mandarina-arrayana',
      name: 'Mandarina Arrayana',
      variety: 'Arrayana / Oneco Dulce',
      category: 'Frutas',
      accentHex: '#F59E0B',
      wholesalePrice: 3200,
      retailPrice: 5800,
      wholesaleMinUnit: 'Canastilla 20 kg',
      wholesalePackKg: 20,
      retailUnit: 'kg a granel',
      change24hWholesale: -2.0,
      change24hRetail: -1.1,
      change30dWholesale: -18.2,
      change30dRetail: -13.4,
      historicalAvgWholesale: 4100,
      historicalAvgRetail: 6950,
      seasonStatus: 'en_cosecha',
      seasonWindow: 'Oct – Ene (Pico cosecha fin de año)',
      upcomingEstimate: null,
      supplyVolumeIndex: 94,
      monthlyCalendar: [
        'cosecha',
        'siembra',
        'reposo',
        'reposo',
        'siembra',
        'cosecha',
        'cosecha',
        'siembra',
        'cosecha',
        'pico',
        'pico',
        'pico',
      ],
      characteristics: {
        botanicalName: 'Citrus reticulata',
        originRegions: [
          'Cundinamarca (Tequendama)',
          'Risaralda y Caldas',
          'Santander',
        ],
        caliber: 'Mediana-Grande (115–150 g)',
        qualityMetrics: [
          { label: 'Grados Brix', value: '11.4° – 13.2°' },
          { label: 'Pelado', value: 'Fácil desprendimiento' },
          { label: 'Gajos', value: '10 – 12 uniformes' },
          { label: 'Aroma', value: 'Aceites cítricos intensos' },
        ],
        storageTemp: '5.0 °C – 8.0 °C',
        humidity: '88% – 92% HR',
        shelfLife: '12 – 18 días',
        flavorProfile:
          'Muy dulce, aromática y jugosa, ideal para lonchera y consumo directo.',
        buyerTipWholesale:
          'Excelente abastecimiento en plazas de Bogotá y Medellín; alta demanda decembrina.',
        buyerTipRetail:
          'Evitar frutos excesivamente blandos o con piel separada del gajo.',
      },
      seed: 7,
    },
    {
      id: 'platano-harton',
      name: 'Plátano Hartón',
      variety: 'Hartón Llanero / Quindiano Primera',
      category: 'Frutas',
      accentHex: '#65A30D',
      wholesalePrice: 2850,
      retailPrice: 4950,
      wholesaleMinUnit: 'Bolsa / Racimo 25 kg',
      wholesalePackKg: 25,
      retailUnit: 'kg a granel',
      change24hWholesale: 0.4,
      change24hRetail: 0.2,
      change30dWholesale: -2.8,
      change30dRetail: -1.5,
      historicalAvgWholesale: 2950,
      historicalAvgRetail: 5100,
      seasonStatus: 'todo_el_ano',
      seasonWindow: 'Ene – Dic (Producción continua Meta y Eje Cafetero)',
      upcomingEstimate: null,
      supplyVolumeIndex: 85,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'cosecha',
        'pico',
        'pico',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'pico',
        'cosecha',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Musa × paradisiaca',
        originRegions: [
          'Fuente de Oro y Granada, Meta',
          'Armenia y Montenegro, Quindío',
          'Urabá, Antioquia',
        ],
        caliber: 'Grueso Primera (320–420 g/dedo)',
        qualityMetrics: [
          { label: 'Longitud dedo', value: '26 – 32 cm' },
          { label: 'Almidón (verde)', value: '28% – 31%' },
          { label: 'Grado madurez', value: 'Verde / Pintón / Maduro' },
          { label: 'Cicatrices', value: '< 3% en bolsa' },
        ],
        storageTemp: '13.0 °C – 14.5 °C',
        humidity: '85% – 90% HR',
        shelfLife: '12 – 18 días según grado de maduración',
        flavorProfile:
          'Pulpa consistente y dulce al madurar; textura harinosa firme en verde ideal para patacón.',
        buyerTipWholesale:
          'Flujo constante desde los Llanos Orientales y el Quindío; vigilar tiempos de tránsito para evitar maduración adelantada.',
        buyerTipRetail:
          'Escoger dedos verdes de aristas definidas para patacón o amarillos sin manchas negras para maduro.',
      },
      seed: 8,
    },
    {
      id: 'lulo-castilla',
      name: 'Lulo de Castilla',
      variety: 'Lulo La Selva / Castilla Primera',
      category: 'Frutas',
      accentHex: '#CA8A04',
      wholesalePrice: 5400,
      retailPrice: 9200,
      wholesaleMinUnit: 'Canastilla 20 kg',
      wholesalePackKg: 20,
      retailUnit: 'kg a granel',
      change24hWholesale: 2.9,
      change24hRetail: 1.8,
      change30dWholesale: 12.6,
      change30dRetail: 8.9,
      historicalAvgWholesale: 4650,
      historicalAvgRetail: 8100,
      seasonStatus: 'temporada_baja',
      seasonWindow: 'Mar – Ago (Oferta ajustada actual en zona andina)',
      upcomingEstimate: 'Incremento de cortes de Huila y Tolima hacia Febrero',
      supplyVolumeIndex: 42,
      monthlyCalendar: [
        'siembra',
        'cosecha',
        'pico',
        'pico',
        'cosecha',
        'cosecha',
        'pico',
        'cosecha',
        'siembra',
        'reposo',
        'reposo',
        'siembra',
      ],
      characteristics: {
        botanicalName: 'Solanum quitoense',
        originRegions: [
          'San Agustín y Palestina, Huila',
          'Cajamarca, Tolima',
          'Urrao, Antioquia',
        ],
        caliber: 'Primera (65–90 g/fruto)',
        qualityMetrics: [
          { label: 'Grados Brix', value: '8.2° – 9.6°' },
          { label: 'Acidez titulable', value: '2.9% – 3.5%' },
          { label: 'Rendimiento pulpa', value: '62% – 66%' },
          { label: 'Color', value: 'Naranja intenso al madurar' },
        ],
        storageTemp: '7.0 °C – 10.0 °C',
        humidity: '85% – 90% HR',
        shelfLife: '8 – 12 días refrigerado',
        flavorProfile:
          'Pulpa verde translúcida muy aromática, acidez cítrica intensa característica para jugos y lulada.',
        buyerTipWholesale:
          'Menor volumen desde el sur del Huila por lluvias recientes; seleccionar fruta con mínimo 50% de color naranja.',
        buyerTipRetail:
          'Elegir frutos naranjas sin zonas blandas oscuras; maduran rápido a temperatura ambiente.',
      },
      seed: 15,
    },
    {
      id: 'maracuya-huilense',
      name: 'Maracuyá Amarillo',
      variety: 'Amarillo Huilense / Valle Primera',
      category: 'Frutas',
      accentHex: '#EAB308',
      wholesalePrice: 4100,
      retailPrice: 7100,
      wholesaleMinUnit: 'Canastilla / Bolsa 20 kg',
      wholesalePackKg: 20,
      retailUnit: 'kg a granel',
      change24hWholesale: -1.4,
      change24hRetail: -0.7,
      change30dWholesale: -9.2,
      change30dRetail: -5.8,
      historicalAvgWholesale: 4550,
      historicalAvgRetail: 7650,
      seasonStatus: 'en_cosecha',
      seasonWindow: 'Oct – Ene (Cosecha activa Huila y Valle del Cauca)',
      upcomingEstimate: null,
      supplyVolumeIndex: 82,
      monthlyCalendar: [
        'cosecha',
        'siembra',
        'cosecha',
        'pico',
        'pico',
        'cosecha',
        'siembra',
        'reposo',
        'cosecha',
        'pico',
        'pico',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Passiflora edulis f. flavicarpa',
        originRegions: [
          'Rivera y Campoalegre, Huila',
          'Roldanillo, Valle del Cauca',
          'Lejanías, Meta',
        ],
        caliber: 'Primera / Grueso (110–150 g/fruto)',
        qualityMetrics: [
          { label: 'Grados Brix', value: '13.2° – 15.6°' },
          { label: 'Acidez', value: '3.2% – 4.0%' },
          { label: 'Rendimiento jugo', value: '34% – 40%' },
          { label: 'Peso específico', value: 'Alto (lleno de pulpa)' },
        ],
        storageTemp: '7.0 °C – 10.0 °C',
        humidity: '85% – 90% HR',
        shelfLife: '12 – 16 días',
        flavorProfile:
          'Aroma tropical exótico, pulpa amarillo naranja intensa con acidez refrescante.',
        buyerTipWholesale:
          'Buen ingreso desde el Huila; priorizar frutos pesados respecto a su volumen para asegurar mayor rendimiento de pulpa.',
        buyerTipRetail:
          'La cáscara ligeramente arrugada indica mayor concentración de dulzor en su interior.',
      },
      seed: 16,
    },
    {
      id: 'pina-oro-miel',
      name: 'Piña Oro Miel (MD2)',
      variety: 'Golden MD2 Dulce',
      category: 'Frutas',
      accentHex: '#F59E0B',
      wholesalePrice: 2500,
      retailPrice: 4500,
      wholesaleMinUnit: 'Canastilla / Granel 20 kg',
      wholesalePackKg: 20,
      retailUnit: 'kg por unidad',
      change24hWholesale: -0.8,
      change24hRetail: -0.4,
      change30dWholesale: -5.5,
      change30dRetail: -3.2,
      historicalAvgWholesale: 2700,
      historicalAvgRetail: 4750,
      seasonStatus: 'todo_el_ano',
      seasonWindow: 'Ene – Dic (Producción continua Santander y Valle)',
      upcomingEstimate: null,
      supplyVolumeIndex: 88,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'pico',
        'pico',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'pico',
        'cosecha',
        'pico',
      ],
      characteristics: {
        botanicalName: 'Ananas comosus cv. MD2',
        originRegions: [
          'Lebrija y Rionegro, Santander',
          'Dagua y Restrepo, Valle del Cauca',
          'Tauramena, Casanare',
        ],
        caliber: 'Calibre 7–9 (1.5 – 2.1 kg/unidad)',
        qualityMetrics: [
          { label: 'Grados Brix', value: '14.0° – 16.5°' },
          { label: 'Acidez', value: '0.55% – 0.70% (baja acidez)' },
          { label: 'Corona', value: 'Verde compacta firme' },
          { label: 'Translucidez pulpa', value: 'Óptima dorada' },
        ],
        storageTemp: '7.5 °C – 10.0 °C',
        humidity: '85% – 90% HR',
        shelfLife: '14 – 20 días',
        flavorProfile:
          'Pulpa amarillo oro muy dulce, baja acidez y corazón comestible suave.',
        buyerTipWholesale:
          'Oferta continua en Lebrija (Santander); revisar ausencia de golpe mecánico en la base.',
        buyerTipRetail:
          'Aroma dulce en la base y color dorado en los ojos inferiores indican punto ideal.',
      },
      seed: 17,
    },
    {
      id: 'banano-uraba',
      name: 'Banano Urabá / Criollo',
      variety: 'Cavendish Exportación / Mercado Nacional',
      category: 'Frutas',
      accentHex: '#EAB308',
      wholesalePrice: 2100,
      retailPrice: 3850,
      wholesaleMinUnit: 'Caja 20 kg',
      wholesalePackKg: 20,
      retailUnit: 'kg a granel',
      change24hWholesale: 0.2,
      change24hRetail: 0.0,
      change30dWholesale: -1.4,
      change30dRetail: -0.9,
      historicalAvgWholesale: 2150,
      historicalAvgRetail: 3900,
      seasonStatus: 'todo_el_ano',
      seasonWindow: 'Ene – Dic (Abasto continuo Urabá y Magdalena)',
      upcomingEstimate: null,
      supplyVolumeIndex: 94,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Musa acuminata (AAA)',
        originRegions: [
          'Apartadó y Turbo (Urabá), Antioquia',
          'Zona Bananera, Magdalena',
          'Quindío',
        ],
        caliber: 'Primera (140–185 g/dedo)',
        qualityMetrics: [
          { label: 'Grados Brix (maduro)', value: '19.0° – 22.0°' },
          { label: 'Grado maduración', value: 'Etapa 4 – 5 (Amarillo punta verde)' },
          { label: 'Potasio', value: '358 mg / 100 g' },
          { label: 'Mancha látex', value: 'Lavado en empacadora' },
        ],
        storageTemp: '13.0 °C – 14.0 °C',
        humidity: '85% – 90% HR',
        shelfLife: '7 – 12 días post-cámara maduración',
        flavorProfile:
          'Textura cremosa dulce y alta densidad energética, con mínima variación de precio anual.',
        buyerTipWholesale:
          'Precio muy estable todo el año; controlar temperatura en transporte para evitar quemadura por frío (< 12 °C).',
        buyerTipRetail:
          'Comprar racimos amarillos con puntas levemente verdes para que duren toda la semana.',
      },
      seed: 18,
    },
    {
      id: 'cebolla-cabezona',
      name: 'Cebolla Cabezona Blanca',
      variety: 'Cabezona Boyacense / Ocañera',
      category: 'Hortalizas',
      accentHex: '#64748B',
      wholesalePrice: 2400,
      retailPrice: 4350,
      wholesaleMinUnit: 'Bulto 50 kg',
      wholesalePackKg: 50,
      retailUnit: 'kg a granel',
      change24hWholesale: -1.2,
      change24hRetail: -0.6,
      change30dWholesale: -6.4,
      change30dRetail: -4.1,
      historicalAvgWholesale: 2700,
      historicalAvgRetail: 4750,
      seasonStatus: 'en_cosecha',
      seasonWindow: 'Oct – Ene (Cosecha activa Boyacá y Norte de Santander)',
      upcomingEstimate: null,
      supplyVolumeIndex: 84,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'siembra',
        'siembra',
        'cosecha',
        'cosecha',
        'reposo',
        'siembra',
        'cosecha',
        'pico',
        'pico',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Allium cepa',
        originRegions: [
          'Duitama y Tibasosa, Boyacá',
          'Ocaña, Norte de Santander',
          'Cundinamarca',
        ],
        caliber: 'Pareja / Gruesa (65–85 mm diámetro)',
        qualityMetrics: [
          { label: 'Curado cuello', value: 'Cerrado y seco' },
          { label: 'Sólidos solubles', value: '9.8% – 11.4%' },
          { label: 'Túnicas secas', value: '2 – 3 capas intactas' },
          { label: 'Pungencia', value: 'Media aromática' },
        ],
        storageTemp: '2.0 °C – 5.0 °C (bodega seca)',
        humidity: '65% – 70% HR',
        shelfLife: '45 – 75 días',
        flavorProfile:
          'Bulbo blanco crujiente de sabor aromático limpio, base indispensable de guisos y sofritos.',
        buyerTipWholesale:
          'Buen volumen desde Boyacá y Ocaña mantiene precios estables por bulto de 50 kg.',
        buyerTipRetail:
          'Revisar que el bulbo esté firme en la base y sin brotes verdes en la corona.',
      },
      seed: 9,
    },
    {
      id: 'cebolla-junca',
      name: 'Cebolla Junca (Larga)',
      variety: 'Junca Aquitania Primera',
      category: 'Hortalizas',
      accentHex: '#16A34A',
      wholesalePrice: 3100,
      retailPrice: 5600,
      wholesaleMinUnit: 'Rueda / Atado 25 kg',
      wholesalePackKg: 25,
      retailUnit: 'kg / atado',
      change24hWholesale: 0.9,
      change24hRetail: 0.5,
      change30dWholesale: 4.2,
      change30dRetail: 2.8,
      historicalAvgWholesale: 3050,
      historicalAvgRetail: 5450,
      seasonStatus: 'todo_el_ano',
      seasonWindow: 'Ene – Dic (Cosecha continua Aquitania y Risaralda)',
      upcomingEstimate: null,
      supplyVolumeIndex: 81,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'pico',
        'pico',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Allium fistulosum',
        originRegions: [
          'Aquitania (Lago de Tota), Boyacá',
          'La Florida / Pereira, Risaralda',
          'Nariño',
        ],
        caliber: 'Tallos gruesos parejos (45–55 cm)',
        qualityMetrics: [
          { label: 'Grosor tallo', value: '14 – 18 mm' },
          { label: 'Turgencia hoja', value: 'Verde erecta sin marchitez' },
          { label: 'Limpieza', value: 'Lavada sin raíz excesiva' },
          { label: 'Humedad', value: '90% frescura' },
        ],
        storageTemp: '0.5 °C – 2.0 °C',
        humidity: '95% HR',
        shelfLife: '7 – 12 días refrigerada',
        flavorProfile:
          'Tallo blanco carnoso y rama verde intensa con aroma fresco tradicional de la cocina colombiana.',
        buyerTipWholesale:
          'Abasto diario desde Aquitania hacia Bogotá y Bucaramanga; revisar atados sin exceso de humedad en centro.',
        buyerTipRetail:
          'Escoger tallos blancos firmes y hojas verdes turgentes sin puntas amarillas.',
      },
      seed: 10,
    },
    {
      id: 'zanahoria-chantenay',
      name: 'Zanahoria Chantenay',
      variety: 'Royal Chantenay Lavada Primera',
      category: 'Hortalizas',
      accentHex: '#EA580C',
      wholesalePrice: 1850,
      retailPrice: 3400,
      wholesaleMinUnit: 'Bulto 50 kg',
      wholesalePackKg: 50,
      retailUnit: 'kg a granel',
      change24hWholesale: -1.1,
      change24hRetail: -0.5,
      change30dWholesale: -6.8,
      change30dRetail: -4.2,
      historicalAvgWholesale: 2100,
      historicalAvgRetail: 3750,
      seasonStatus: 'todo_el_ano',
      seasonWindow: 'Ene – Dic (Rotación continua Sabana y Boyacá)',
      upcomingEstimate: null,
      supplyVolumeIndex: 88,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'cosecha',
        'pico',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'pico',
        'cosecha',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Daucus carota',
        originRegions: [
          'Villapinzón y Madrid, Cundinamarca',
          'Tunja, Boyacá',
          'San Pedro de los Milagros, Antioquia',
        ],
        caliber: 'Primera / Gruesa (14–19 cm largo)',
        qualityMetrics: [
          { label: 'Grados Brix', value: '7.5° – 9.2°' },
          { label: 'Beta-caroteno', value: 'Alto (naranja intenso)' },
          { label: 'Corazón interno', value: 'Delgado y tierno' },
          { label: 'Rajaduras', value: '< 2% por bulto' },
        ],
        storageTemp: '0.0 °C – 2.0 °C',
        humidity: '95% HR',
        shelfLife: '30 – 60 días en cuarto frío',
        flavorProfile:
          'Raíz crocante y dulce, sin centro leñoso y de color naranja uniforme.',
        buyerTipWholesale:
          'Excelente abastecimiento desde Villapinzón y Antioquia; preferir bulto lavado reciente sin humedad retenida.',
        buyerTipRetail:
          'Elegir piezas firmes, de piel lisa y sin brotes ni cuello verdoso.',
      },
      seed: 19,
    },
    {
      id: 'pimenton-rojo',
      name: 'Pimentón Rojo Primera',
      variety: 'Nathalie / Lamuyo Invernadero',
      category: 'Hortalizas',
      accentHex: '#DC2626',
      wholesalePrice: 4600,
      retailPrice: 7800,
      wholesaleMinUnit: 'Canastilla 16 kg',
      wholesalePackKg: 16,
      retailUnit: 'kg a granel',
      change24hWholesale: -2.2,
      change24hRetail: -1.0,
      change30dWholesale: -10.4,
      change30dRetail: -6.8,
      historicalAvgWholesale: 5250,
      historicalAvgRetail: 8600,
      seasonStatus: 'en_cosecha',
      seasonWindow: 'Oct – Ene (Cosecha activa Santander y Valle)',
      upcomingEstimate: null,
      supplyVolumeIndex: 83,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'siembra',
        'cosecha',
        'cosecha',
        'siembra',
        'reposo',
        'cosecha',
        'cosecha',
        'pico',
        'pico',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Capsicum annuum',
        originRegions: [
          'Piedecuesta y Los Santos, Santander',
          'Dagua y Palmira, Valle del Cauca',
          'Sutamarchán, Boyacá',
        ],
        caliber: 'Primera / Parejo (180–240 g/unidad)',
        qualityMetrics: [
          { label: 'Grosor pericarpio', value: '6.5 – 8.0 mm' },
          { label: 'Grados Brix', value: '6.5° – 8.0°' },
          { label: 'Coloración', value: 'Rojo brillante > 90%' },
          { label: 'Turgencia', value: 'Pared firme sin arrugas' },
        ],
        storageTemp: '7.0 °C – 10.0 °C',
        humidity: '90% – 95% HR',
        shelfLife: '12 – 18 días',
        flavorProfile:
          'Pared carnosa muy dulce sin picor, ideal para guisos, rellenos y asados.',
        buyerTipWholesale:
          'Mayor oferta desde Santander mejora cotización por canastilla de 16 kg.',
        buyerTipRetail:
          'Escoger frutos pesados, brillantes y con pedúnculo verde fresco.',
      },
      seed: 20,
    },
    {
      id: 'papa-pastusa',
      name: 'Papa Pastusa Suprema',
      variety: 'Parda Pastusa / Suprema Lavada',
      category: 'Tubérculos y Raíces',
      accentHex: '#B45309',
      wholesalePrice: 1950,
      retailPrice: 3450,
      wholesaleMinUnit: 'Bulto 50 kg',
      wholesalePackKg: 50,
      retailUnit: 'kg a granel',
      change24hWholesale: -2.5,
      change24hRetail: -1.4,
      change30dWholesale: -14.8,
      change30dRetail: -9.8,
      historicalAvgWholesale: 2450,
      historicalAvgRetail: 4100,
      seasonStatus: 'en_cosecha',
      seasonWindow: 'Oct – Ene (Cosecha fuerte Altiplano Cundiboyacense y Nariño)',
      upcomingEstimate: null,
      supplyVolumeIndex: 93,
      monthlyCalendar: [
        'pico',
        'cosecha',
        'siembra',
        'siembra',
        'cosecha',
        'cosecha',
        'cosecha',
        'siembra',
        'cosecha',
        'pico',
        'pico',
        'pico',
      ],
      characteristics: {
        botanicalName: 'Solanum tuberosum',
        originRegions: [
          'Ventaquemada y Tunja, Boyacá',
          'Zipaquirá y Chocontá, Cundinamarca',
          'Túquerres, Nariño',
        ],
        caliber: 'Gruesa Primera (65–90 mm)',
        qualityMetrics: [
          { label: 'Materia seca', value: '21.5% – 23.5%' },
          { label: 'Gravedad específica', value: '1.084 – 1.092' },
          { label: 'Daño mecánico', value: '< 2%' },
          { label: 'Tierras / impurezas', value: 'Lavada o cepillada' },
        ],
        storageTemp: '6.0 °C – 8.0 °C (bodega oscura)',
        humidity: '90% HR',
        shelfLife: '45 – 90 días en oscuridad',
        flavorProfile:
          'Textura harinosa suave y sabor terroso tradicional ideal para ajiaco, sopas, puré y papa salada.',
        buyerTipWholesale:
          'Cosecha abundante en Boyacá y Cundinamarca ubica el bulto de 50 kg en mínimos del trimestre.',
        buyerTipRetail:
          'Guardar en lugar fresco y oscuro en casa para evitar brotes o coloración verde.',
      },
      seed: 11,
    },
    {
      id: 'papa-criolla',
      name: 'Papa Criolla Lavada',
      variety: 'Criolla Colombia Amarilla (Yema de Huevo)',
      category: 'Tubérculos y Raíces',
      accentHex: '#D97706',
      wholesalePrice: 3400,
      retailPrice: 5800,
      wholesaleMinUnit: 'Bulto 50 kg',
      wholesalePackKg: 50,
      retailUnit: 'kg a granel',
      change24hWholesale: -1.9,
      change24hRetail: -1.1,
      change30dWholesale: -9.5,
      change30dRetail: -6.2,
      historicalAvgWholesale: 3850,
      historicalAvgRetail: 6350,
      seasonStatus: 'en_cosecha',
      seasonWindow: 'Oct – Feb (Cosecha activa Sibaté, Subachoque y Boyacá)',
      upcomingEstimate: null,
      supplyVolumeIndex: 87,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'siembra',
        'cosecha',
        'cosecha',
        'siembra',
        'cosecha',
        'cosecha',
        'cosecha',
        'pico',
        'pico',
        'pico',
      ],
      characteristics: {
        botanicalName: 'Solanum phureja',
        originRegions: [
          'Sibaté y Subachoque, Cundinamarca',
          'Chocontá, Cundinamarca',
          'Boyacá y Nariño',
        ],
        caliber: 'Primera / Pareja (35–55 mm)',
        qualityMetrics: [
          { label: 'Color pulpa', value: 'Amarillo intenso yema' },
          { label: 'Materia seca', value: '22.0% – 24.0%' },
          { label: 'Reposo tubérculo', value: 'Corto (fresca)' },
          { label: 'Cocción rápida', value: '12 – 16 min' },
        ],
        storageTemp: '8.0 °C – 10.0 °C (oscuridad)',
        humidity: '85% – 90% HR',
        shelfLife: '10 – 15 días (consumo rápido)',
        flavorProfile:
          'Pulpa amarillo vivo cremosa que espesa el ajiaco y fríe crujiente por fuera con centro suave.',
        buyerTipWholesale:
          'Por su corto periodo de reposo brota rápido; comprar rotación de máximo 5–7 días.',
        buyerTipRetail:
          'Elegir tubérculos firmes sin brotes en los ojos ni zonas verdosas.',
      },
      seed: 21,
    },
    {
      id: 'yuca-llanera',
      name: 'Yuca Llanera / Armenia',
      variety: 'Chirosa / ICA Armenia Parafinada',
      category: 'Tubérculos y Raíces',
      accentHex: '#92400E',
      wholesalePrice: 2250,
      retailPrice: 3950,
      wholesaleMinUnit: 'Bolsa / Bulto 30 kg',
      wholesalePackKg: 30,
      retailUnit: 'kg a granel',
      change24hWholesale: 0.5,
      change24hRetail: 0.3,
      change30dWholesale: -3.5,
      change30dRetail: -2.0,
      historicalAvgWholesale: 2400,
      historicalAvgRetail: 4150,
      seasonStatus: 'todo_el_ano',
      seasonWindow: 'Ene – Dic (Rotación continua Meta, Quindío y Córdoba)',
      upcomingEstimate: null,
      supplyVolumeIndex: 83,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Manihot esculenta',
        originRegions: [
          'Granada y Villavicencio, Meta',
          'Armenia, Quindío',
          'Montería, Córdoba',
        ],
        caliber: 'Primera (22–32 cm largo · 5–8 cm diámetro)',
        qualityMetrics: [
          { label: 'Tiempo de cocción', value: '18 – 24 min (blandita)' },
          { label: 'Contenido almidón', value: '31% – 34%' },
          { label: 'Tratamiento', value: 'Parafinada (larga vida)' },
          { label: 'Vetas oscuras', value: 'Ausentes al corte' },
        ],
        storageTemp: '3.0 °C – 5.0 °C (parafinada)',
        humidity: '85% – 90% HR',
        shelfLife: '20 – 30 días parafinada / 4 días fresca',
        flavorProfile:
          'Pulpa blanca cremosa que ablanda uniformemente sin hebras leñosas.',
        buyerTipWholesale:
          'Preferir yuca parafinada de Meta o Quindío para reducir merma por deterioro vascular en bodega.',
        buyerTipRetail:
          'Revisar que el corte en los extremos sea blanco puro y húmedo, sin líneas grises o negras.',
      },
      seed: 12,
    },
    {
      id: 'frijol-cargamanto',
      name: 'Fríjol Cargamanto Rojo',
      variety: 'Cargamanto / Radical Primera',
      category: 'Granos y Legumbres',
      accentHex: '#9F1239',
      wholesalePrice: 10800,
      retailPrice: 15600,
      wholesaleMinUnit: 'Bulto 50 kg',
      wholesalePackKg: 50,
      retailUnit: 'bolsa 500 g / kg',
      change24hWholesale: -1.1,
      change24hRetail: -0.5,
      change30dWholesale: -7.2,
      change30dRetail: -4.4,
      historicalAvgWholesale: 11650,
      historicalAvgRetail: 16500,
      seasonStatus: 'en_cosecha',
      seasonWindow: 'Oct – Dic (Trilla reciente Antioquia y Huila)',
      upcomingEstimate: null,
      supplyVolumeIndex: 87,
      monthlyCalendar: [
        'reposo',
        'siembra',
        'siembra',
        'siembra',
        'cosecha',
        'cosecha',
        'reposo',
        'siembra',
        'cosecha',
        'pico',
        'pico',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Phaseolus vulgaris',
        originRegions: [
          'El Carmen y San Vicente, Antioquia',
          'Pitalito, Huila',
          'Tolima',
        ],
        caliber: 'Grano grande moteado uniforme',
        qualityMetrics: [
          { label: 'Humedad grano', value: '12.0% – 13.5%' },
          { label: 'Cocción (con remojo)', value: '45 – 60 min' },
          { label: 'Proteína cruda', value: '22.8%' },
          { label: 'Pureza varietal', value: '98.5%' },
        ],
        storageTemp: '12.0 °C – 18.0 °C (bodega seca)',
        humidity: '55% – 65% HR',
        shelfLife: '12 – 18 meses en costal sellado',
        flavorProfile:
          'Grano de cosecha reciente que produce caldo espeso y textura mantequillosa en bandeja paisa o cazuela.',
        buyerTipWholesale:
          'Buena oportunidad de acopio con grano nuevo del Oriente Antioqueño y Huila.',
        buyerTipRetail:
          'Escoger grano brillante y parejo, sin arrugas ni perforaciones.',
      },
      seed: 13,
    },
    {
      id: 'arroz-blanco',
      name: 'Arroz Blanco Grado 1',
      variety: 'Fedearroz 2000 / Cristalizado',
      category: 'Granos y Legumbres',
      accentHex: '#CA8A04',
      wholesalePrice: 3650,
      retailPrice: 5200,
      wholesaleMinUnit: 'Bulto 50 kg (arroba / paca)',
      wholesalePackKg: 50,
      retailUnit: 'bolsa 1 kg',
      change24hWholesale: 0.3,
      change24hRetail: 0.1,
      change30dWholesale: 2.1,
      change30dRetail: 1.4,
      historicalAvgWholesale: 3580,
      historicalAvgRetail: 5100,
      seasonStatus: 'proxima_cosecha',
      seasonWindow: 'Dic – Feb y Jul – Sep (Próxima salida Llanos y Tolima)',
      upcomingEstimate: 'Nuevo ingreso de trilla regional en ~4 semanas',
      supplyVolumeIndex: 74,
      monthlyCalendar: [
        'pico',
        'cosecha',
        'siembra',
        'siembra',
        'siembra',
        'cosecha',
        'pico',
        'pico',
        'cosecha',
        'siembra',
        'siembra',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Oryza sativa',
        originRegions: [
          'Saldaña y Espinal, Tolima',
          'Puerto López y Granada, Meta',
          'Yopal, Casanare',
        ],
        caliber: 'Grano largo entero (> 92% grano entero)',
        qualityMetrics: [
          { label: 'Grano partido', value: '< 6%' },
          { label: 'Humedad', value: '12.5% – 13.0%' },
          { label: 'Centro blanco', value: '< 1.5%' },
          { label: 'Rendimiento cocción', value: '2.6x volumen' },
        ],
        storageTemp: '12.0 °C – 20.0 °C (seco)',
        humidity: '55% – 62% HR',
        shelfLife: '12 – 18 meses',
        flavorProfile:
          'Grano blanco suelto de cocción uniforme y aroma neutro limpio.',
        buyerTipWholesale:
          'Precios estables en antesala de la cosecha de fin de año del Tolima; evaluar compras quincenales.',
        buyerTipRetail:
          'Revisar empaque sellado con fecha de empaque reciente para máxima soltura al cocinar.',
      },
      seed: 14,
    },
    {
      id: 'maiz-amarillo',
      name: 'Maíz Amarillo Trillado',
      variety: 'Tecnificado / Trillado Primera',
      category: 'Granos y Legumbres',
      accentHex: '#B45309',
      wholesalePrice: 2950,
      retailPrice: 4600,
      wholesaleMinUnit: 'Bulto 50 kg',
      wholesalePackKg: 50,
      retailUnit: 'kg / bolsa 1 kg',
      change24hWholesale: -0.7,
      change24hRetail: -0.3,
      change30dWholesale: -4.6,
      change30dRetail: -2.4,
      historicalAvgWholesale: 3120,
      historicalAvgRetail: 4800,
      seasonStatus: 'en_cosecha',
      seasonWindow: 'Oct – Ene (Cosecha segundo semestre Córdoba, Meta y Tolima)',
      upcomingEstimate: null,
      supplyVolumeIndex: 89,
      monthlyCalendar: [
        'cosecha',
        'reposo',
        'siembra',
        'siembra',
        'siembra',
        'cosecha',
        'cosecha',
        'siembra',
        'cosecha',
        'pico',
        'pico',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Zea mays',
        originRegions: [
          'Cereté, Córdoba',
          'Puerto Gaitán, Meta',
          'Espinal, Tolima',
        ],
        caliber: 'Grano entero limpio Grado 1',
        qualityMetrics: [
          { label: 'Humedad recibo', value: '13.0% – 14.0%' },
          { label: 'Impurezas', value: '< 1.5%' },
          { label: 'Grano partido', value: '< 3%' },
          { label: 'Peso hectolítrico', value: '75 – 78 kg/hl' },
        ],
        storageTemp: '12.0 °C – 18.0 °C (silo seco)',
        humidity: '55% – 62% HR',
        shelfLife: '12 – 18 meses',
        flavorProfile:
          'Grano amarillo dorado de alto rendimiento para arepas, mazamorra, envueltos y molienda.',
        buyerTipWholesale:
          'Cosecha de segundo semestre en Meta y Córdoba favorece contratos de volumen a buen precio.',
        buyerTipRetail:
          'Revisar grano entero seco sin polvo blanco ni olor a humedad.',
      },
      seed: 22,
    },
    {
      id: 'guayaba-pera',
      name: 'Guayaba Pera',
      variety: 'Pera / Palmira Primera',
      category: 'Frutas',
      accentHex: '#15803D',
      wholesalePrice: 2450,
      retailPrice: 4400,
      wholesaleMinUnit: 'Canastilla 20 kg',
      wholesalePackKg: 20,
      retailUnit: 'kg a granel',
      change24hWholesale: -1.6,
      change24hRetail: -0.9,
      change30dWholesale: -8.8,
      change30dRetail: -5.2,
      historicalAvgWholesale: 2750,
      historicalAvgRetail: 4800,
      seasonStatus: 'en_cosecha',
      seasonWindow: 'Oct – Ene (Cosecha activa Santander y Boyacá)',
      upcomingEstimate: null,
      supplyVolumeIndex: 88,
      monthlyCalendar: [
        'cosecha',
        'siembra',
        'cosecha',
        'pico',
        'cosecha',
        'siembra',
        'reposo',
        'cosecha',
        'cosecha',
        'pico',
        'pico',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Psidium guajava',
        originRegions: [
          'Vélez y Barbosa, Santander',
          'Moniquirá, Boyacá',
          'Palmira, Valle del Cauca',
        ],
        caliber: 'Primera / Pera (130–180 g/fruto)',
        qualityMetrics: [
          { label: 'Grados Brix', value: '9.5° – 11.8°' },
          { label: 'Vitamina C', value: '180 – 228 mg/100 g' },
          { label: 'Firmeza', value: 'Pintón firme para transporte' },
          { label: 'Sanidad cáscara', value: 'Libre de picadura' },
        ],
        storageTemp: '8.0 °C – 10.0 °C',
        humidity: '85% – 90% HR',
        shelfLife: '7 – 10 días',
        flavorProfile:
          'Pulpa rosada muy aromática, dulce y carnosa, ideal para jugo, bocadillo y consumo fresco.',
        buyerTipWholesale:
          'Alto ingreso desde la hoya del río Suárez; seleccionar frutos amarillo-verdosos firmes.',
        buyerTipRetail:
          'Elegir piezas de aroma dulce intenso y piel lisa sin golpes oscuros.',
      },
      seed: 23,
    },
    {
      id: 'papaya-maradol',
      name: 'Papaya Maradol',
      variety: 'Maradol Roja / Tainung Primera',
      category: 'Frutas',
      accentHex: '#EA580C',
      wholesalePrice: 2300,
      retailPrice: 4200,
      wholesaleMinUnit: 'Canastilla 20 kg',
      wholesalePackKg: 20,
      retailUnit: 'kg por unidad',
      change24hWholesale: 0.6,
      change24hRetail: 0.4,
      change30dWholesale: -3.2,
      change30dRetail: -1.8,
      historicalAvgWholesale: 2450,
      historicalAvgRetail: 4350,
      seasonStatus: 'todo_el_ano',
      seasonWindow: 'Ene – Dic (Producción continua Meta, Córdoba y Huila)',
      upcomingEstimate: null,
      supplyVolumeIndex: 86,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'pico',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'pico',
        'cosecha',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Carica papaya',
        originRegions: [
          'Granada y Lejanías, Meta',
          'Valencia, Córdoba',
          'Campoalegre, Huila',
        ],
        caliber: 'Mediana-Grande (1.4 – 2.2 kg/unidad)',
        qualityMetrics: [
          { label: 'Grados Brix', value: '11.0° – 13.5°' },
          { label: 'Coloración corte', value: '2 – 3 vetas amarillas' },
          { label: 'Grosor pulpa', value: '3.2 – 4.0 cm' },
          { label: 'Cavidad seminal', value: 'Estrecha' },
        ],
        storageTemp: '10.0 °C – 12.0 °C',
        humidity: '85% – 90% HR',
        shelfLife: '10 – 14 días',
        flavorProfile:
          'Pulpa salmón rojizo suave y dulce con bajo contenido de fibra.',
        buyerTipWholesale:
          'Envolver piezas individualmente en papel periódico en canastilla para evitar magulladuras en tránsito.',
        buyerTipRetail:
          'Escoger ejemplares con franjas amarillas uniformes y sin zonas blandas en los extremos.',
      },
      seed: 24,
    },
    {
      id: 'mora-castilla',
      name: 'Mora de Castilla',
      variety: 'Castilla Con/Sin Espina Primera',
      category: 'Frutas',
      accentHex: '#881337',
      wholesalePrice: 4800,
      retailPrice: 8400,
      wholesaleMinUnit: 'Canastilla 10 kg',
      wholesalePackKg: 10,
      retailUnit: 'bolsa 500 g / kg',
      change24hWholesale: -2.1,
      change24hRetail: -1.2,
      change30dWholesale: -10.5,
      change30dRetail: -6.9,
      historicalAvgWholesale: 5400,
      historicalAvgRetail: 9200,
      seasonStatus: 'en_cosecha',
      seasonWindow: 'Oct – Ene (Cosecha activa Cundinamarca y Santander)',
      upcomingEstimate: null,
      supplyVolumeIndex: 84,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'siembra',
        'cosecha',
        'cosecha',
        'reposo',
        'siembra',
        'cosecha',
        'cosecha',
        'pico',
        'pico',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Rubus glaucus',
        originRegions: [
          'Pasca y San Bernardo, Cundinamarca',
          'Piedecuesta, Santander',
          'Santa Rosa de Cabal, Risaralda',
        ],
        caliber: 'Primera (5.5 – 7.5 g/fruto)',
        qualityMetrics: [
          { label: 'Grados Brix', value: '7.8° – 9.4°' },
          { label: 'Acidez', value: '2.4% – 3.0%' },
          { label: 'Coloración', value: 'Púrpura oscuro brillante' },
          { label: 'Integridad drupa', value: 'Sin aplastamiento' },
        ],
        storageTemp: '0.5 °C – 2.0 °C',
        humidity: '90% – 95% HR',
        shelfLife: '4 – 6 días refrigerada',
        flavorProfile:
          'Fruto morado intenso con sabor agridulce profundo, excelente para jugos, mermeladas y salsas.',
        buyerTipWholesale:
          'Alta rotación; exigir canastillas planas o vasos de 500 g para evitar pérdida de jugo por peso propio.',
        buyerTipRetail:
          'Congelar porciones lavadas y secas si no se consumen en los primeros 3 días.',
      },
      seed: 25,
    },
    {
      id: 'cilantro-fresco',
      name: 'Cilantro Fresco',
      variety: 'Patimorado / Castilla Atado',
      category: 'Hortalizas',
      accentHex: '#16A34A',
      wholesalePrice: 3800,
      retailPrice: 7500,
      wholesaleMinUnit: 'Atado / Bulto 12 kg',
      wholesalePackKg: 12,
      retailUnit: 'atado 250 g (equiv. kg)',
      change24hWholesale: 2.4,
      change24hRetail: 1.3,
      change30dWholesale: 7.5,
      change30dRetail: 4.8,
      historicalAvgWholesale: 3600,
      historicalAvgRetail: 7100,
      seasonStatus: 'todo_el_ano',
      seasonWindow: 'Ene – Dic (Corte diario Sabana y Oriente Antioqueño)',
      upcomingEstimate: null,
      supplyVolumeIndex: 79,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Coriandrum sativum',
        originRegions: [
          'Sibaté y Madrid, Cundinamarca',
          'Rionegro y Marinilla, Antioquia',
          'Boyacá',
        ],
        caliber: 'Manojos frescos (25–32 cm altura)',
        qualityMetrics: [
          { label: 'Turgencia hoja', value: 'Verde vivo sin amarillamiento' },
          { label: 'Aceites esenciales', value: 'Alto aroma cítrico-herbal' },
          { label: 'Raíz', value: 'Limpia o recortada' },
          { label: 'Humedad', value: 'Pre-enfriado hidrocooling' },
        ],
        storageTemp: '0.0 °C – 2.0 °C',
        humidity: '95% HR',
        shelfLife: '6 – 9 días en bolsa ventilada',
        flavorProfile:
          'Hojas tiernas muy aromáticas, esenciales en caldos, ají, guacamole y sopas colombianas.',
        buyerTipWholesale:
          'Sensible a exceso de calor en transporte; evitar bultos compactados con hojas quemadas.',
        buyerTipRetail:
          'Conservar en nevera envuelto en toalla de papel ligeramente húmeda dentro de recipiente cerrado.',
      },
      seed: 26,
    },
    {
      id: 'carne-res-lomo',
      name: 'Carne de Res (Lomo / Cadera)',
      variety: 'Res Primera Empacada al Vacío',
      category: 'Carnes y Pollo',
      accentHex: '#991B1B',
      wholesalePrice: 22400,
      retailPrice: 32800,
      wholesaleMinUnit: 'Caja / Posta al vacío 15 kg',
      wholesalePackKg: 15,
      retailUnit: 'kg corte limpio',
      change24hWholesale: 0.7,
      change24hRetail: 0.4,
      change30dWholesale: 2.8,
      change30dRetail: 1.9,
      historicalAvgWholesale: 21800,
      historicalAvgRetail: 31900,
      seasonStatus: 'todo_el_ano',
      seasonWindow: 'Ene – Dic (Beneficio continuo Córdoba, Meta y Antioquia)',
      upcomingEstimate: null,
      supplyVolumeIndex: 88,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'pico',
      ],
      characteristics: {
        botanicalName: 'Bos taurus / Bos indicus (Corte Primera)',
        originRegions: [
          'Montería y Cereté, Córdoba',
          'Villavicencio, Meta',
          'Puerto Berrío, Antioquia',
        ],
        caliber: 'Posta limpia sin exceso de grasa externa',
        qualityMetrics: [
          { label: 'pH post-mortem', value: '5.5 – 5.8 (óptimo)' },
          { label: 'Maduración vacío', value: '7 – 14 días' },
          { label: 'Color músculo', value: 'Rojo cereza brillante' },
          { label: 'Inocuidad', value: 'Planta certificada INVIMA' },
        ],
        storageTemp: '0.0 °C – 2.0 °C',
        humidity: 'Cadena fría continua',
        shelfLife: '21 – 30 días al vacío / 4 días al corte',
        flavorProfile:
          'Corte magro y tierno de alta jugosidad para asar, plancha y medallones.',
        buyerTipWholesale:
          'Solicitar trazabilidad de planta de beneficio INVIMA y verificar integridad del sello al vacío en recepción.',
        buyerTipRetail:
          'Preferir carne rojo cereza de grasa blanca firme y sin acumulación de líquido turbio en bandeja.',
      },
      seed: 27,
    },
    {
      id: 'carne-res-corriente',
      name: 'Carne de Res (Sobrebarriga / Molida)',
      variety: 'Res Segunda / Magra Comercial',
      category: 'Carnes y Pollo',
      accentHex: '#B91C1C',
      wholesalePrice: 18200,
      retailPrice: 26900,
      wholesaleMinUnit: 'Caja 15 kg',
      wholesalePackKg: 15,
      retailUnit: 'kg a granel',
      change24hWholesale: 0.5,
      change24hRetail: 0.3,
      change30dWholesale: 1.9,
      change30dRetail: 1.2,
      historicalAvgWholesale: 17900,
      historicalAvgRetail: 26300,
      seasonStatus: 'todo_el_ano',
      seasonWindow: 'Ene – Dic (Abasto permanente nacional)',
      upcomingEstimate: null,
      supplyVolumeIndex: 90,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'pico',
      ],
      characteristics: {
        botanicalName: 'Bos taurus / Bos indicus',
        originRegions: [
          'Córdoba y Sucre',
          'Yopal, Casanare',
          'Bucaramanga, Santander',
        ],
        caliber: 'Corte para sudado, desmechado y molienda 85/15',
        qualityMetrics: [
          { label: 'Relación magro/grasa', value: '85% / 15%' },
          { label: 'pH muscular', value: '5.5 – 5.8' },
          { label: 'Temperatura recibo', value: '≤ 4.0 °C' },
          { label: 'Certificación', value: 'Guía sanitaria INVIMA' },
        ],
        storageTemp: '0.0 °C – 2.0 °C',
        humidity: 'Cadena fría continua',
        shelfLife: '15 – 21 días al vacío / 3 días molida',
        flavorProfile:
          'Cortes con tejido conectivo sabroso ideales para cocción lenta, sobrebarriga al horno y carne molida diaria.',
        buyerTipWholesale:
          'Estabilidad de precio en fin de año; ideal para abastecimiento de casinos y restaurantes.',
        buyerTipRetail:
          'Pedir molido al momento a partir de pieza entera para máxima frescura y control de grasa.',
      },
      seed: 28,
    },
    {
      id: 'carne-cerdo',
      name: 'Carne de Cerdo (Lomo / Pierna)',
      variety: 'Porcino Tecnificado Carne Magra',
      category: 'Carnes y Pollo',
      accentHex: '#BE123C',
      wholesalePrice: 14800,
      retailPrice: 21500,
      wholesaleMinUnit: 'Posta / Canastilla 20 kg',
      wholesalePackKg: 20,
      retailUnit: 'kg corte limpio',
      change24hWholesale: 1.4,
      change24hRetail: 0.9,
      change30dWholesale: 5.2,
      change30dRetail: 3.6,
      historicalAvgWholesale: 14100,
      historicalAvgRetail: 20600,
      seasonStatus: 'en_cosecha',
      seasonWindow: 'Nov – Dic (Alta disponibilidad y demanda decembrina)',
      upcomingEstimate: null,
      supplyVolumeIndex: 92,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'pico',
        'pico',
      ],
      characteristics: {
        botanicalName: 'Sus scrofa domesticus',
        originRegions: [
          'Santa Rosa de Osos y Donmatías, Antioquia',
          'Buga y Tuluá, Valle del Cauca',
          'Cundinamarca y Eje Cafetero',
        ],
        caliber: 'Lomo / Pierna deshuesada Primera',
        qualityMetrics: [
          { label: 'pH 24h', value: '5.6 – 5.9 (sin exudado)' },
          { label: 'Grasa dorsal', value: 'Fina blanca ≤ 10 mm' },
          { label: 'Color músculo', value: 'Rosado pálido uniforme' },
          { label: 'Sello calidad', value: 'Granja tecnificada Porkcolombia' },
        ],
        storageTemp: '0.0 °C – 2.0 °C',
        humidity: 'Cadena fría continua',
        shelfLife: '14 – 21 días al vacío / 4 días fresco',
        flavorProfile:
          'Carne magra rosada, muy tierna y jugosa, protagonista de perniles, cañón y chuletas de temporada navideña.',
        buyerTipWholesale:
          'Noviembre y diciembre concentran el mayor volumen de beneficio anual; asegurar reservas antes de la segunda semana de diciembre.',
        buyerTipRetail:
          'Elegir piezas de tono rosado uniforme con grasa blanca firme y sin exceso de humedad en bandeja.',
      },
      seed: 29,
    },
    {
      id: 'pollo-entero',
      name: 'Pollo Entero Fresco',
      variety: 'Pollo Blanco / Campesino Sin Vísceras',
      category: 'Carnes y Pollo',
      accentHex: '#D97706',
      wholesalePrice: 8900,
      retailPrice: 12900,
      wholesaleMinUnit: 'Canastilla 20 kg (10 aves)',
      wholesalePackKg: 20,
      retailUnit: 'kg por unidad',
      change24hWholesale: -0.8,
      change24hRetail: -0.4,
      change30dWholesale: -2.5,
      change30dRetail: -1.4,
      historicalAvgWholesale: 9150,
      historicalAvgRetail: 13200,
      seasonStatus: 'todo_el_ano',
      seasonWindow: 'Ene – Dic (Producción avícola continua Santander y Valle)',
      upcomingEstimate: null,
      supplyVolumeIndex: 95,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'pico',
      ],
      characteristics: {
        botanicalName: 'Gallus gallus domesticus',
        originRegions: [
          'Piedecuesta y Bucaramanga, Santander',
          'Buga, Valle del Cauca',
          'Fusagasugá, Cundinamarca',
        ],
        caliber: 'Ave entera 1.7 – 2.1 kg',
        qualityMetrics: [
          { label: 'Temperatura recibo', value: '0.0 °C – 4.0 °C' },
          { label: 'Absorción agua', value: 'Controlada ≤ 8%' },
          { label: 'Piel', value: 'Intacta sin hematomas' },
          { label: 'Rotación', value: 'Beneficio < 24 h' },
        ],
        storageTemp: '0.0 °C – 2.0 °C',
        humidity: 'Refrigeración continua',
        shelfLife: '6 – 8 días refrigerado',
        flavorProfile:
          'Proteína blanca de alta digestibilidad y rendimiento económico por ración.',
        buyerTipWholesale:
          'Gran estabilidad de oferta avícola en Colombia; exigir registro de temperatura ≤ 4 °C al descargue.',
        buyerTipRetail:
          'Verificar piel firme y seca, olor neutro y fecha de empaque reciente.',
      },
      seed: 30,
    },
    {
      id: 'pechuga-pollo',
      name: 'Pechuga de Pollo',
      variety: 'Pechuga Con Hueso / Filete Nacional',
      category: 'Carnes y Pollo',
      accentHex: '#B45309',
      wholesalePrice: 13400,
      retailPrice: 19600,
      wholesaleMinUnit: 'Canastilla 15 kg',
      wholesalePackKg: 15,
      retailUnit: 'kg a granel / bandeja',
      change24hWholesale: -0.6,
      change24hRetail: -0.3,
      change30dWholesale: -1.9,
      change30dRetail: -1.1,
      historicalAvgWholesale: 13700,
      historicalAvgRetail: 19950,
      seasonStatus: 'todo_el_ano',
      seasonWindow: 'Ene – Dic (Abasto continuo nacional)',
      upcomingEstimate: null,
      supplyVolumeIndex: 94,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'pico',
      ],
      characteristics: {
        botanicalName: 'Gallus gallus domesticus',
        originRegions: [
          'Santander',
          'Valle del Cauca',
          'Cundinamarca y Antioquia',
        ],
        caliber: 'Pieza 550 – 750 g',
        qualityMetrics: [
          { label: 'Proteína neta', value: '22.5 g / 100 g' },
          { label: 'Grasa intramuscular', value: '< 2%' },
          { label: 'pH muscular', value: '5.8 – 6.1' },
          { label: 'Inyección salmuera', value: '0% (fresca natural)' },
        ],
        storageTemp: '0.0 °C – 2.0 °C',
        humidity: 'Refrigeración continua',
        shelfLife: '5 – 7 días refrigerada',
        flavorProfile:
          'Corte magro blanco de textura suave y alto rendimiento sin desperdicio.',
        buyerTipWholesale:
          'Diferenciar pechuga 100% natural sin marinado frente a presentaciones con solución añadida.',
        buyerTipRetail:
          'Escoger filetes rosados firmes sin líquido acumulado en la base de la bandeja.',
      },
      seed: 31,
    },
    {
      id: 'tilapia-roja',
      name: 'Tilapia Roja (Mojarra)',
      variety: 'Mojarra Roja Eviscerada Escamada',
      category: 'Pescados',
      accentHex: '#0284C7',
      wholesalePrice: 11200,
      retailPrice: 16800,
      wholesaleMinUnit: 'Canastilla con hielo 20 kg',
      wholesalePackKg: 20,
      retailUnit: 'kg entera fresca',
      change24hWholesale: -1.4,
      change24hRetail: -0.7,
      change30dWholesale: -4.8,
      change30dRetail: -2.9,
      historicalAvgWholesale: 11850,
      historicalAvgRetail: 17500,
      seasonStatus: 'todo_el_ano',
      seasonWindow: 'Ene – Dic (Acuicultura continua Huila y Tolima)',
      upcomingEstimate: null,
      supplyVolumeIndex: 91,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'pico',
        'pico',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Oreochromis sp.',
        originRegions: [
          'Embalse de Betania y Yaguará, Huila',
          'Represa de Prado, Tolima',
          'Meta',
        ],
        caliber: 'Comercial 400 – 550 g/pieza',
        qualityMetrics: [
          { label: 'Temperatura centro', value: '0.0 °C – 2.0 °C (en hielo)' },
          { label: 'Branquias', value: 'Rojo brillante húmedas' },
          { label: 'Ojos', value: 'Claros y convexos' },
          { label: 'Firmeza carne', value: 'Elástica al presionar' },
        ],
        storageTemp: '0.0 °C – 2.0 °C (hielo en escamas)',
        humidity: 'Hielo húmedo continuo',
        shelfLife: '5 – 7 días en hielo / 6 meses congelada',
        flavorProfile:
          'Carne blanca firme y suave, libre de olor fuerte a barro gracias al cultivo en embalse oxigenado.',
        buyerTipWholesale:
          'Huila aporta más del 45% de la producción nacional; revisar proporción hielo/pescado 1:1 en canastilla.',
        buyerTipRetail:
          'Comprobar ojos transparentes, agallas rojas vivas y olor fresco limpio.',
      },
      seed: 32,
    },
    {
      id: 'trucha-arcoiris',
      name: 'Trucha Arcoíris Fresca',
      variety: 'Trucha Mariposa Desespinada / Entera',
      category: 'Pescados',
      accentHex: '#0369A1',
      wholesalePrice: 16500,
      retailPrice: 24200,
      wholesaleMinUnit: 'Caja térmica 15 kg',
      wholesalePackKg: 15,
      retailUnit: 'kg entera / mariposa',
      change24hWholesale: 0.6,
      change24hRetail: 0.4,
      change30dWholesale: 1.8,
      change30dRetail: 1.1,
      historicalAvgWholesale: 16200,
      historicalAvgRetail: 23800,
      seasonStatus: 'todo_el_ano',
      seasonWindow: 'Ene – Dic (Cultivo de aguas frías Boyacá y Antioquia)',
      upcomingEstimate: null,
      supplyVolumeIndex: 85,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'pico',
        'pico',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Oncorhynchus mykiss',
        originRegions: [
          'Lago de Tota / Aquitania, Boyacá',
          'Belmira y Guatapé, Antioquia',
          'Silvia, Cauca y La Cocha, Nariño',
        ],
        caliber: 'Porción 300 – 400 g/unidad',
        qualityMetrics: [
          { label: 'Ácidos Omega-3', value: '1.1 – 1.4 g / 100 g' },
          { label: 'Temperatura recibo', value: '0.0 °C – 2.0 °C' },
          { label: 'Color filete', value: 'Salmón rosado uniforme' },
          { label: 'Agua cultivo', value: 'Fría oxigenada (< 15 °C)' },
        ],
        storageTemp: '0.0 °C – 2.0 °C',
        humidity: 'Hielo en escamas o empaque al vacío',
        shelfLife: '6 – 8 días refrigerada',
        flavorProfile:
          'Carne rosada delicada, rica en ácidos grasos saludables y textura muy suave al ajillo o plancha.',
        buyerTipWholesale:
          'Solicitar presentación mariposa desespinada empacada al vacío para reducir mermas en cocina.',
        buyerTipRetail:
          'Piel húmeda brillante con franja iridiscente intacta y carne elástica sin separación de espinas.',
      },
      seed: 33,
    },
    {
      id: 'cachama-blanca',
      name: 'Cachama Blanca',
      variety: 'Cachama Llanera Eviscerada',
      category: 'Pescados',
      accentHex: '#0F766E',
      wholesalePrice: 9600,
      retailPrice: 14500,
      wholesaleMinUnit: 'Canastilla con hielo 20 kg',
      wholesalePackKg: 20,
      retailUnit: 'kg entera fresca',
      change24hWholesale: -1.1,
      change24hRetail: -0.6,
      change30dWholesale: -3.8,
      change30dRetail: -2.2,
      historicalAvgWholesale: 10050,
      historicalAvgRetail: 15000,
      seasonStatus: 'todo_el_ano',
      seasonWindow: 'Ene – Dic (Acuicultura continua Meta y Casanare)',
      upcomingEstimate: null,
      supplyVolumeIndex: 88,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'pico',
        'pico',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Piaractus brachypomus',
        originRegions: [
          'Villavicencio y Acacías, Meta',
          'Yopal, Casanare',
          'Córdoba y Huila',
        ],
        caliber: 'Comercial 500 – 800 g/pieza',
        qualityMetrics: [
          { label: 'Temperatura recibo', value: '0.0 °C – 2.0 °C' },
          { label: 'Rendimiento filete', value: '48% – 52%' },
          { label: 'Branquias', value: 'Rojo intenso sin mucosidad' },
          { label: 'Firmeza abdomen', value: 'Terso firme' },
        ],
        storageTemp: '0.0 °C – 2.0 °C',
        humidity: 'Hielo en escamas continuo',
        shelfLife: '5 – 7 días en hielo',
        flavorProfile:
          'Pescado blanco de carne jugosa con buen contenido graso natural, ideal para sancocho, sudado o frito.',
        buyerTipWholesale:
          'Excelente alternativa económica frente a tilapia o pesca de río; validar eviscerado limpio sin restos biliares.',
        buyerTipRetail:
          'Preferir piezas de abdomen firme, escamas adheridas y aroma neutro a agua dulce.',
      },
      seed: 34,
    },
    {
      id: 'bagre-rayado',
      name: 'Bagre Rayado (Posta / Filete)',
      variety: 'Bagre del Magdalena / Posta Fresca',
      category: 'Pescados',
      accentHex: '#1D4ED8',
      wholesalePrice: 21500,
      retailPrice: 31900,
      wholesaleMinUnit: 'Caja térmica 15 kg',
      wholesalePackKg: 15,
      retailUnit: 'kg posta / filete',
      change24hWholesale: 2.3,
      change24hRetail: 1.5,
      change30dWholesale: 9.8,
      change30dRetail: 6.4,
      historicalAvgWholesale: 19600,
      historicalAvgRetail: 29400,
      seasonStatus: 'temporada_baja',
      seasonWindow: 'Ene – Mar (Subienda) · Actual oferta reducida',
      upcomingEstimate: 'Mayor ingreso esperado en subienda de Enero – Febrero',
      supplyVolumeIndex: 44,
      monthlyCalendar: [
        'pico',
        'pico',
        'cosecha',
        'siembra',
        'reposo',
        'reposo',
        'cosecha',
        'cosecha',
        'reposo',
        'reposo',
        'siembra',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Pseudoplatystoma magdaleniatum',
        originRegions: [
          'Barrancabermeja, Santander',
          'Puerto Berrío, Antioquia',
          'Honda, Tolima',
        ],
        caliber: 'Posta gruesa (talla mínima legal ≥ 80 cm)',
        qualityMetrics: [
          { label: 'Talla mínima legal', value: '≥ 80 cm (AUNAP)' },
          { label: 'Temperatura recibo', value: '0.0 °C – 2.0 °C (o -18 °C)' },
          { label: 'Color posta', value: 'Blanco rosáceo limpio' },
          { label: 'Espinas', value: 'Mínimas (columna central)' },
        ],
        storageTemp: '0.0 °C – 2.0 °C / -18 °C congelado',
        humidity: 'Empaque sellado / hielo',
        shelfLife: '4 – 5 días fresco / 6 meses congelado',
        flavorProfile:
          'Carne blanca compacta y sabrosa sin espinas finas, clásica de la gastronomía ribereña del Magdalena.',
        buyerTipWholesale:
          'Verificar cumplimiento de talla mínima legal AUNAP y periodos de veda; oferta ajustada antes de la subienda de enero.',
        buyerTipRetail:
          'Revisar postas firmes que no se deshagan al tacto y sin olor amoniacal.',
      },
      seed: 35,
    },
    {
      id: 'lechuga-batavia',
      name: 'Lechuga Batavia',
      variety: 'Batavia / Crespa Sabana Primera',
      category: 'Hortalizas',
      accentHex: '#16A34A',
      wholesalePrice: 2800,
      retailPrice: 5200,
      wholesaleMinUnit: 'Canastilla 10 kg',
      wholesalePackKg: 10,
      retailUnit: 'kg / unidad',
      change24hWholesale: -1.3,
      change24hRetail: -0.6,
      change30dWholesale: -5.4,
      change30dRetail: -3.1,
      historicalAvgWholesale: 3050,
      historicalAvgRetail: 5500,
      seasonStatus: 'todo_el_ano',
      seasonWindow: 'Ene – Dic (Producción continua Sabana de Bogotá y Antioquia)',
      upcomingEstimate: null,
      supplyVolumeIndex: 89,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Lactuca sativa var. capitata',
        originRegions: [
          'Madrid y Mosquera, Cundinamarca',
          'Cota, Cundinamarca',
          'Marinilla, Antioquia',
        ],
        caliber: 'Cabeza compacta (380–480 g/unidad)',
        qualityMetrics: [
          { label: 'Turgencia hoja', value: 'Crujiente sin bordes quemados' },
          { label: 'Compacidad cabeza', value: 'Firme cerrada' },
          { label: 'Pre-enfriado', value: 'Vacuum cooling / frío' },
          { label: 'Limpieza', value: 'Sin tierra ni plagas' },
        ],
        storageTemp: '0.5 °C – 2.0 °C',
        humidity: '95% HR',
        shelfLife: '10 – 14 días refrigerada',
        flavorProfile:
          'Hojas verdes muy crujientes y frescas de sabor suave, ideales para ensaladas y hamburguesas.',
        buyerTipWholesale:
          'Excelente abastecimiento diario en Corabastos; evitar cajas apiladas sin ventilación para prevenir oxidación del tallo.',
        buyerTipRetail:
          'Elegir cabezas firmes y pesadas con hojas externas intactas sin manchas cafés.',
      },
      seed: 36,
    },
    {
      id: 'brocoli-fresco',
      name: 'Brócoli Fresco',
      variety: 'Legacy / Avenger Cabeza Primera',
      category: 'Hortalizas',
      accentHex: '#15803D',
      wholesalePrice: 4200,
      retailPrice: 7400,
      wholesaleMinUnit: 'Canastilla 12 kg',
      wholesalePackKg: 12,
      retailUnit: 'kg / cabeza',
      change24hWholesale: -1.8,
      change24hRetail: -0.9,
      change30dWholesale: -7.6,
      change30dRetail: -4.8,
      historicalAvgWholesale: 4650,
      historicalAvgRetail: 8000,
      seasonStatus: 'en_cosecha',
      seasonWindow: 'Oct – Ene (Cosecha activa Sabana y Oriente Antioqueño)',
      upcomingEstimate: null,
      supplyVolumeIndex: 86,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'siembra',
        'cosecha',
        'cosecha',
        'siembra',
        'cosecha',
        'cosecha',
        'cosecha',
        'pico',
        'pico',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Brassica oleracea var. italica',
        originRegions: [
          'Cota y Chía, Cundinamarca',
          'Marinilla, Antioquia',
          'Tunja, Boyacá',
        ],
        caliber: 'Cabeza compacta (400–520 g)',
        qualityMetrics: [
          { label: 'Grano florete', value: 'Cerrado verde azulado' },
          { label: 'Amarillamiento', value: '0% (frescura óptima)' },
          { label: 'Longitud tallo', value: '14 – 16 cm recortado' },
          { label: 'Cadena fría', value: '0 – 2 °C con hielo' },
        ],
        storageTemp: '0.0 °C – 2.0 °C',
        humidity: '95% HR',
        shelfLife: '10 – 14 días refrigerado',
        flavorProfile:
          'Floretes firmes con sabor herbal ligeramente dulce al cocerse al vapor.',
        buyerTipWholesale:
          'Exigir floretes compactos sin apertura amarilla ni tallos fibrosos huecos.',
        buyerTipRetail:
          'Buscar pellas de color verde oscuro uniforme y tallo húmedo al corte.',
      },
      seed: 37,
    },
    {
      id: 'ahuyama-zapallo',
      name: 'Ahuyama / Zapallo',
      variety: 'Ahuyama Llanera / Bolón Primera',
      category: 'Hortalizas',
      accentHex: '#D97706',
      wholesalePrice: 1650,
      retailPrice: 3100,
      wholesaleMinUnit: 'Bulto 40 kg',
      wholesalePackKg: 40,
      retailUnit: 'kg entera / tajada',
      change24hWholesale: -0.6,
      change24hRetail: -0.3,
      change30dWholesale: -4.2,
      change30dRetail: -2.5,
      historicalAvgWholesale: 1780,
      historicalAvgRetail: 3300,
      seasonStatus: 'todo_el_ano',
      seasonWindow: 'Ene – Dic (Cosecha continua Meta, Tolima y Costa Caribe)',
      upcomingEstimate: null,
      supplyVolumeIndex: 89,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'pico',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'pico',
        'cosecha',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Cucurbita moschata',
        originRegions: [
          'Granada, Meta',
          'El Espinal, Tolima',
          'Córdoba y Santander',
        ],
        caliber: 'Pieza entera 2.0 – 3.2 kg',
        qualityMetrics: [
          { label: 'Pulpa interna', value: 'Naranja intenso carnosa' },
          { label: 'Grados Brix', value: '8.5° – 11.0°' },
          { label: 'Cáscara', value: 'Dura intacta con pedúnculo' },
          { label: 'Materia seca', value: '14% – 18%' },
        ],
        storageTemp: '10.0 °C – 15.0 °C (bodega seca)',
        humidity: '65% – 75% HR',
        shelfLife: '45 – 75 días entera',
        flavorProfile:
          'Pulpa dulce y aterciopelada al cocinar, perfecta para cremas, sancocho y repostería.',
        buyerTipWholesale:
          'Muy bajo costo de almacenamiento; verificar pedúnculo seco sano para larga vida en bodega.',
        buyerTipRetail:
          'Preferir piezas pesadas de cáscara dura sin abolladuras húmedas.',
      },
      seed: 38,
    },
    {
      id: 'granadilla-huila',
      name: 'Granadilla de Huila',
      variety: 'Granadilla Colombiana Extra / Primera',
      category: 'Frutas',
      accentHex: '#EA580C',
      wholesalePrice: 6800,
      retailPrice: 11500,
      wholesaleMinUnit: 'Canastilla / Caja 12 kg',
      wholesalePackKg: 12,
      retailUnit: 'kg / bandeja',
      change24hWholesale: 1.5,
      change24hRetail: 0.9,
      change30dWholesale: 6.4,
      change30dRetail: 4.1,
      historicalAvgWholesale: 6400,
      historicalAvgRetail: 10900,
      seasonStatus: 'en_cosecha',
      seasonWindow: 'Oct – Ene (Cosecha activa Huila y Urrao)',
      upcomingEstimate: null,
      supplyVolumeIndex: 78,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'siembra',
        'cosecha',
        'pico',
        'pico',
        'cosecha',
        'siembra',
        'cosecha',
        'pico',
        'pico',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Passiflora ligularis',
        originRegions: [
          'Palestina y Pitalito, Huila',
          'Urrao, Antioquia',
          'Cajamarca, Tolima',
        ],
        caliber: 'Primera / Extra (105–130 g/unidad)',
        qualityMetrics: [
          { label: 'Grados Brix', value: '14.5° – 16.8°' },
          { label: 'Color cáscara', value: 'Naranja dorado con pecas' },
          { label: 'Integridad', value: 'Sin fisuras ni hundimientos' },
          { label: 'Rendimiento pulpa', value: '50% – 55%' },
        ],
        storageTemp: '7.0 °C – 9.0 °C',
        humidity: '85% – 90% HR',
        shelfLife: '14 – 21 días',
        flavorProfile:
          'Arilo grisáceo translúcido muy dulce, perfumado y sin acidez agresiva.',
        buyerTipWholesale:
          'Huila lidera producción nacional; proteger en caja con separadores para evitar fractura de cáscara.',
        buyerTipRetail:
          'Frutos pesados de color naranja intenso garantizan cavidad completamente llena de pulpa.',
      },
      seed: 39,
    },
    {
      id: 'uchuva-exportacion',
      name: 'Uchuva Dorada',
      variety: 'Ecotipo Colombia Sin Capacho / Con Capacho',
      category: 'Frutas',
      accentHex: '#F59E0B',
      wholesalePrice: 5900,
      retailPrice: 10400,
      wholesaleMinUnit: 'Canastilla 8 kg',
      wholesalePackKg: 8,
      retailUnit: 'canastilla 500 g / kg',
      change24hWholesale: -1.7,
      change24hRetail: -0.9,
      change30dWholesale: -8.4,
      change30dRetail: -5.3,
      historicalAvgWholesale: 6500,
      historicalAvgRetail: 11200,
      seasonStatus: 'en_cosecha',
      seasonWindow: 'Oct – Feb (Cosecha Cundinamarca y Boyacá)',
      upcomingEstimate: null,
      supplyVolumeIndex: 87,
      monthlyCalendar: [
        'pico',
        'cosecha',
        'cosecha',
        'siembra',
        'cosecha',
        'cosecha',
        'reposo',
        'siembra',
        'cosecha',
        'pico',
        'pico',
        'pico',
      ],
      characteristics: {
        botanicalName: 'Physalis peruviana',
        originRegions: [
          'Granada y Silvania, Cundinamarca',
          'Ventaquemada, Boyacá',
          'La Unión, Antioquia',
        ],
        caliber: '18 – 22 mm diámetro (4.5 – 6 g/fruto)',
        qualityMetrics: [
          { label: 'Grados Brix', value: '13.5° – 15.5°' },
          { label: 'Color', value: 'Amarillo naranja uniforme' },
          { label: 'Rajado', value: '< 2%' },
          { label: 'Capacho', value: 'Seco dorado o descapachada' },
        ],
        storageTemp: '4.0 °C – 7.0 °C',
        humidity: '80% – 85% HR',
        shelfLife: '18 – 28 días con capacho',
        flavorProfile:
          'Baya exótica agridulce muy aromática de alto valor en mercado nacional y exportación.',
        buyerTipWholesale:
          'La presentación con capacho seco conserva casi el doble de vida útil en plaza.',
        buyerTipRetail:
          'Preferir frutos firmes de color dorado intenso sin rajaduras en la piel.',
      },
      seed: 40,
    },
    {
      id: 'arracacha-amarilla',
      name: 'Arracacha Amarilla',
      variety: 'Amarilla Común Cajamarca Primera',
      category: 'Tubérculos y Raíces',
      accentHex: '#CA8A04',
      wholesalePrice: 3600,
      retailPrice: 6200,
      wholesaleMinUnit: 'Bulto 50 kg',
      wholesalePackKg: 50,
      retailUnit: 'kg a granel',
      change24hWholesale: -1.1,
      change24hRetail: -0.5,
      change30dWholesale: -5.8,
      change30dRetail: -3.4,
      historicalAvgWholesale: 3900,
      historicalAvgRetail: 6550,
      seasonStatus: 'todo_el_ano',
      seasonWindow: 'Ene – Dic (Producción continua Cajamarca, Boyacá y Cundinamarca)',
      upcomingEstimate: null,
      supplyVolumeIndex: 82,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'pico',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'pico',
        'cosecha',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Arracacia xanthorrhiza',
        originRegions: [
          'Cajamarca, Tolima',
          'Boyacá',
          'Pasca, Cundinamarca',
        ],
        caliber: 'Raíz reservante Primera (250–380 g)',
        qualityMetrics: [
          { label: 'Color pulpa', value: 'Amarillo vivo uniforme' },
          { label: 'Almidón fino', value: '20% – 24%' },
          { label: 'Firmeza', value: 'Tersa sin blandura' },
          { label: 'Lavado', value: 'Limpia sin raíz fibrosa' },
        ],
        storageTemp: '4.0 °C – 7.0 °C',
        humidity: '88% – 92% HR',
        shelfLife: '7 – 12 días refrigerada',
        flavorProfile:
          'Aroma característico a apio dulce y textura cremosa que aporta cuerpo al ajiaco y sancocho.',
        buyerTipWholesale:
          'Cajamarca abastece cerca del 50% del país; rotar inventario rápido pues se deshidrata y ablanda rápido al ambiente.',
        buyerTipRetail:
          'Elegir raíces firmes sin zonas blandas oscuras ni olor fermentado.',
      },
      seed: 41,
    },
    {
      id: 'lenteja-importada',
      name: 'Lenteja Seca Primera',
      variety: 'Lenteja Pardina / Chilena Seleccionada',
      category: 'Granos y Legumbres',
      accentHex: '#92400E',
      wholesalePrice: 6400,
      retailPrice: 9200,
      wholesaleMinUnit: 'Bulto 50 kg',
      wholesalePackKg: 50,
      retailUnit: 'bolsa 500 g / kg',
      change24hWholesale: 0.4,
      change24hRetail: 0.2,
      change30dWholesale: 1.8,
      change30dRetail: 1.1,
      historicalAvgWholesale: 6300,
      historicalAvgRetail: 9050,
      seasonStatus: 'todo_el_ano',
      seasonWindow: 'Ene – Dic (Disponibilidad permanente en centrales)',
      upcomingEstimate: null,
      supplyVolumeIndex: 92,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Lens culinaris',
        originRegions: [
          'Empacadoras Bogotá / Cundinamarca',
          'Medellín, Antioquia',
          'Cali, Valle del Cauca',
        ],
        caliber: 'Grano mediano limpio (> 98% pureza)',
        qualityMetrics: [
          { label: 'Humedad grano', value: '11.5% – 13.0%' },
          { label: 'Tiempo cocción', value: '25 – 35 min (sin remojo)' },
          { label: 'Impurezas', value: '< 0.5%' },
          { label: 'Proteína cruda', value: '24.6%' },
        ],
        storageTemp: '12.0 °C – 20.0 °C (seco)',
        humidity: '55% – 62% HR',
        shelfLife: '12 – 18 meses',
        flavorProfile:
          'Grano tierno de cocción rápida sin necesidad de remojo previo, sabor suave ligeramente terroso.',
        buyerTipWholesale:
          'Alta estabilidad de cotización todo el año; verificar baja tasa de grano partido y empaque hermético.',
        buyerTipRetail:
          'Revisar uniformidad de color verde-café sin granos opacos ni polvo en el fondo de la bolsa.',
      },
      seed: 42,
    },
    {
      id: 'arveja-verde',
      name: 'Arveja Verde en Vaina',
      variety: 'Santa Isabel / Andina Primera',
      category: 'Granos y Legumbres',
      accentHex: '#15803D',
      wholesalePrice: 5800,
      retailPrice: 9600,
      wholesaleMinUnit: 'Bulto 50 kg',
      wholesalePackKg: 50,
      retailUnit: 'kg en vaina / desgranada',
      change24hWholesale: -2.0,
      change24hRetail: -1.1,
      change30dWholesale: -9.8,
      change30dRetail: -6.2,
      historicalAvgWholesale: 6450,
      historicalAvgRetail: 10300,
      seasonStatus: 'en_cosecha',
      seasonWindow: 'Oct – Ene (Cosecha activa Nariño y Cundinamarca)',
      upcomingEstimate: null,
      supplyVolumeIndex: 85,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'siembra',
        'siembra',
        'cosecha',
        'cosecha',
        'reposo',
        'siembra',
        'cosecha',
        'pico',
        'pico',
        'cosecha',
      ],
      characteristics: {
        botanicalName: 'Pisum sativum',
        originRegions: [
          'Ipiales y Pupiales, Nariño',
          'Pasca y Cabrera, Cundinamarca',
          'Boyacá',
        ],
        caliber: 'Vaina llena (6 – 8 granos por vaina)',
        qualityMetrics: [
          { label: 'Rendimiento desgranado', value: '45% – 50% grano' },
          { label: 'Turgencia vaina', value: 'Verde brillante llena' },
          { label: 'Grados Brix grano', value: '10.0° – 12.0°' },
          { label: 'Mancha antracnosis', value: '< 2%' },
        ],
        storageTemp: '0.5 °C – 2.0 °C',
        humidity: '90% – 95% HR',
        shelfLife: '7 – 10 días en vaina',
        flavorProfile:
          'Grano verde dulce y tierno, indispensable en arroz con pollo, sopas y guisos andinos.',
        buyerTipWholesale:
          'Alto ingreso desde Nariño hacia Cali y Bogotá reduce precio del bulto de 50 kg; evaluar rendimiento al desgranar.',
        buyerTipRetail:
          'Escoger vainas verdes infladas y crujientes que suenen al partirlas, evitando vainas amarillentas.',
      },
      seed: 43,
    },
    {
      id: 'pernil-pollo',
      name: 'Pernil de Pollo Fresco',
      variety: 'Muslo con Contramuslo Nacional',
      category: 'Carnes y Pollo',
      accentHex: '#B45309',
      wholesalePrice: 9800,
      retailPrice: 14400,
      wholesaleMinUnit: 'Canastilla 20 kg',
      wholesalePackKg: 20,
      retailUnit: 'kg a granel / bandeja',
      change24hWholesale: -0.5,
      change24hRetail: -0.2,
      change30dWholesale: -1.8,
      change30dRetail: -1.0,
      historicalAvgWholesale: 10050,
      historicalAvgRetail: 14650,
      seasonStatus: 'todo_el_ano',
      seasonWindow: 'Ene – Dic (Producción avícola continua Santander y Valle)',
      upcomingEstimate: null,
      supplyVolumeIndex: 94,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'pico',
      ],
      characteristics: {
        botanicalName: 'Gallus gallus domesticus',
        originRegions: [
          'Piedecuesta, Santander',
          'Buga, Valle del Cauca',
          'Fusagasugá, Cundinamarca',
        ],
        caliber: 'Pieza 300 – 380 g',
        qualityMetrics: [
          { label: 'Temperatura recibo', value: '0.0 °C – 4.0 °C' },
          { label: 'Piel y color', value: 'Limpia sin hematomas' },
          { label: 'Humedad libre', value: 'Controlada en bandeja' },
          { label: 'Beneficio', value: '< 24 h planta INVIMA' },
        ],
        storageTemp: '0.0 °C – 2.0 °C',
        humidity: 'Refrigeración continua',
        shelfLife: '5 – 7 días refrigerado',
        flavorProfile:
          'Corte de mayor jugosidad y sabor que la pechuga, ideal para asados, sudados y arroz con pollo.',
        buyerTipWholesale:
          'Corte de altísima rotación en restaurantes y hogares; verificar cadena fría estricta ≤ 4 °C.',
        buyerTipRetail:
          'Escoger piezas firmes, olor neutro fresco y piel intacta sin exceso de agua en empaque.',
      },
      seed: 44,
    },
    {
      id: 'robalo-fresco',
      name: 'Róbalo Blanco (Posta / Filete)',
      variety: 'Róbalo Marino Pacífico / Caribe',
      category: 'Pescados',
      accentHex: '#0369A1',
      wholesalePrice: 26800,
      retailPrice: 38900,
      wholesaleMinUnit: 'Caja térmica 15 kg',
      wholesalePackKg: 15,
      retailUnit: 'kg filete / posta',
      change24hWholesale: 1.6,
      change24hRetail: 1.0,
      change30dWholesale: 5.4,
      change30dRetail: 3.5,
      historicalAvgWholesale: 25400,
      historicalAvgRetail: 37200,
      seasonStatus: 'todo_el_ano',
      seasonWindow: 'Ene – Dic (Desembarque Pacífico y Caribe colombiano)',
      upcomingEstimate: null,
      supplyVolumeIndex: 76,
      monthlyCalendar: [
        'cosecha',
        'cosecha',
        'pico',
        'pico',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'cosecha',
        'pico',
      ],
      characteristics: {
        botanicalName: 'Centropomus undecimalis',
        originRegions: [
          'Buenaventura, Valle del Cauca',
          'Cartagena, Bolívar',
          'Tumaco, Nariño',
        ],
        caliber: 'Filete / Posta gruesa (talla comercial)',
        qualityMetrics: [
          { label: 'Temperatura centro', value: '0.0 °C – 2.0 °C (o -18 °C)' },
          { label: 'Color carne', value: 'Blanco perlado translúcido' },
          { label: 'Textura', value: 'Lascas firmes elásticas' },
          { label: 'Aroma', value: 'Brisa marina limpia' },
        ],
        storageTemp: '0.0 °C – 2.0 °C / -18 °C congelado',
        humidity: 'Hielo en escamas / vacío',
        shelfLife: '4 – 5 días fresco / 6 meses congelado',
        flavorProfile:
          'Pescado marino premium de carne blanca delicada en lascas firmes, ideal a la plancha, en ceviche o cazuela.',
        buyerTipWholesale:
          'Confirmar origen de flota artesanal o comercial autorizada y mantenimiento continuo en escama o ultra-congelado.',
        buyerTipRetail:
          'Revisar filetes blancos brillantes firmes que recuperen su forma al presionar suavemente.',
      },
      seed: 45,
    },
    ...EXTRA_RAW_PRODUCT_DEFS,
    ...EXTRA_DEFS,
  ];

  return rawDefs.map((rawDef) => {
    const sip = SIPSA_PRODUCTS[rawDef.id];
    let def = rawDef;
    if (sip) {
      const hubs = Object.values(sip);
      const base = sip.bogota?.med ?? Math.round(hubs.reduce((a, h) => a + h.med, 0) / hubs.length);
      const k = base / rawDef.wholesalePrice;
      const ref = sip.bogota ?? hubs[0];
      def = {
        ...rawDef,
        wholesalePrice: base,
        retailPrice: roundCop(rawDef.retailPrice * k),
        historicalAvgWholesale: roundCop(rawDef.historicalAvgWholesale * k),
        historicalAvgRetail: roundCop(rawDef.historicalAvgRetail * k),
        change24hWholesale: tendToPct(ref.tend),
        change24hRetail: tendToPct(ref.tend),
        change30dWholesale: 0,
        change30dRetail: 0,
      };
    }
    const serie = serieMensual(rawDef.id);
    const soloMensual = !sip && serie && serie.puntos[serie.puntos.length - 1][0] === '2026-10';
    if (soloMensual && serie) {
      const base = serie.puntos[serie.puntos.length - 1][1];
      const k = base / rawDef.wholesalePrice;
      def = {
        ...rawDef,
        wholesalePrice: base,
        retailPrice: roundCop(rawDef.retailPrice * k),
        historicalAvgWholesale: roundCop(rawDef.historicalAvgWholesale * k),
        historicalAvgRetail: roundCop(rawDef.historicalAvgRetail * k),
        change24hWholesale: 0,
        change24hRetail: 0,
        change30dWholesale: 0,
        change30dRetail: 0,
      };
    }
    const extra = PRODUCT_EXTRA_DATA[def.id];
    const dailyHistory = buildDailyHistory(
      def.wholesalePrice,
      def.retailPrice,
      def.historicalAvgWholesale,
      def.seed,
      def.change30dWholesale
    );
    const prevPoint =
      dailyHistory.length >= 2 ? dailyHistory[dailyHistory.length - 2] : null;
    const prevWholesaleRaw =
      prevPoint && prevPoint.wholesale !== def.wholesalePrice
        ? prevPoint.wholesale
        : roundCop(
            def.wholesalePrice /
              Math.max(0.75, 1 + def.change24hWholesale / 100)
          );
    const prevRetailRaw =
      prevPoint && prevPoint.retail !== def.retailPrice
        ? prevPoint.retail
        : roundCop(
            def.retailPrice / Math.max(0.75, 1 + def.change24hRetail / 100)
          );
    const minutesAgo = ((def.seed * 7 + 3) % 42) + 1;
    const initialUpdatedIso = new Date(
      Date.now() - minutesAgo * 60_000
    ).toISOString();

    return {
      id: def.id,
      name: def.name,
      variety: def.variety,
      category: def.category,
      imageUrl: def.imageUrl ?? `./assets/products/${def.id}.svg`,
      accentHex: def.accentHex,
      wholesalePrice: def.wholesalePrice,
      retailPrice: def.retailPrice,
      // Sin dato de la semana anterior: no se inventa un precio previo.
      previousWholesalePrice: def.wholesalePrice,
      previousRetailPrice: def.retailPrice,
      wholesaleMinUnit: def.wholesaleMinUnit,
      wholesalePackKg: def.wholesalePackKg,
      retailUnit: def.retailUnit,
      individualUnit: extra?.individualUnit ?? null,
      nutrition: nutricionTcac(def.id),
      regionalPrices: buildRegionalPrices(def).filter((reg) => Boolean(sip?.[reg.regionId])).map((reg) => {
        const h = sip![reg.regionId];
        const ratio = def.retailPrice / def.wholesalePrice;
        return {
          ...reg,
          wholesalePrice: h.med,
          retailPrice: roundCop(h.med * Math.max(1.16, ratio)),
          factor: Number((h.med / def.wholesalePrice).toFixed(4)),
          verified: true,
          sipsaMarket: h.market,
          sipsaMin: h.min,
          sipsaMax: h.max,
          sipsaTend: h.tend,
        };
      }),
      verified: Boolean(sip) || Boolean(soloMensual) || EXTRA_IDS.has(def.id),
      fichaBasica: EXTRA_IDS.has(def.id),
      source: sip || EXTRA_IDS.has(def.id) ? 'DANE – SIPSA' : soloMensual ? 'DANE – SIPSA mensual (oct 2026)' : null,
      realHistory: Boolean(serie),
      historyCity: serie?.ciudad ?? null,
      sipsaName: EXTRA_IDS.has(def.id) ? def.name : sip ? (sip.bogota ?? Object.values(sip)[0]).sipsaName : soloMensual ? MENSUAL[def.id].nombre : null,
      change24hWholesale: def.change24hWholesale,
      change24hRetail: def.change24hRetail,
      change30dWholesale: def.change30dWholesale,
      change30dRetail: def.change30dRetail,
      historicalAvgWholesale: def.historicalAvgWholesale,
      historicalAvgRetail: def.historicalAvgRetail,
      seasonStatus: def.seasonStatus,
      seasonWindow: def.seasonWindow,
      upcomingEstimate: def.upcomingEstimate,
      supplyVolumeIndex: def.supplyVolumeIndex,
      monthlyCalendar: def.monthlyCalendar,
      characteristics: def.characteristics,
      dailyHistory,
      monthlyHistory: serie
        ? historialReal(soloMensual ? serie.puntos.slice(0, -1) : serie.puntos, def.wholesalePrice, def.retailPrice / def.wholesalePrice)
        : buildMonthlyHistory(
        def.wholesalePrice,
        def.retailPrice,
        def.monthlyCalendar,
        def.retailPrice / def.wholesalePrice,
        def.seed
      ),
      lastUpdated: sip || EXTRA_IDS.has(def.id) ? SIPSA_DATE_ISO : soloMensual ? '2026-10-31T12:00:00-05:00' : initialUpdatedIso,
    };
  });
}

export class MarketEngine {
  public products: AgriculturalProduct[];
  public rules: AlertRule[];
  public alerts: MarketAlertEvent[];
  private listeners: Set<(eventType: string, data: unknown) => void> =
    new Set();
  private intervalHandle: ReturnType<typeof setInterval> | null = null;
  private tickCounter = 0;

  constructor() {
    this.products = createInitialProducts();
    const now = Date.now();
    this.rules = [
      {
        id: 'rule-avocado-drop',
        productId: 'aguacate-hass',
        productName: 'Aguacate Hass',
        channel: 'mayorista',
        condition: 'below',
        threshold: 5500,
        active: true,
        createdAt: new Date(now - 86400000 * 3).toISOString(),
      },
      {
        id: 'rule-lemon-spike',
        productId: 'limon-tahiti',
        productName: 'Limón Tahití',
        channel: 'mayorista',
        condition: 'above',
        threshold: 5100,
        active: true,
        createdAt: new Date(now - 86400000 * 2).toISOString(),
      },
      {
        id: 'rule-tomato-retail',
        productId: 'tomate-chonto',
        productName: 'Tomate Chonto',
        channel: 'consumidor',
        condition: 'below',
        threshold: 4400,
        active: true,
        createdAt: new Date(now - 86400000).toISOString(),
      },
    ];

    // Sin alertas inventadas: solo las que dispare el usuario con sus reglas.
    this.alerts = [];
  }

  public start() {
    if (this.intervalHandle) return;
    this.intervalHandle = setInterval(() => {
      this.stepMarket();
    }, 3500);
  }

  public stop() {
    if (this.intervalHandle) {
      clearInterval(this.intervalHandle);
      this.intervalHandle = null;
    }
  }

  public subscribe(fn: (eventType: string, data: unknown) => void) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private broadcast(eventType: string, data: unknown) {
    for (const fn of this.listeners) {
      fn(eventType, data);
    }
  }

  private stepMarket() {
    this.tickCounter++;
    // Precios oficiales: no se simulan movimientos.
    if (this.tickCounter > 0) return;
    const count = 2;
    for (let k = 0; k < count; k++) {
      const idx = (this.tickCounter * 3 + k * 7) % this.products.length;
      const product = this.products[idx];

      const seasonalBias =
        product.seasonStatus === 'en_cosecha'
          ? -0.0012
          : product.seasonStatus === 'temporada_baja'
            ? 0.0018
            : 0.0002;
      const randDelta = (Math.random() - 0.5) * 0.014 + seasonalBias;

      const oldWholesale = product.wholesalePrice;
      const oldRetail = product.retailPrice;

      const nextWholesale = roundCop(oldWholesale * (1 + randDelta));
      const retailDelta = randDelta * 0.55 + (Math.random() - 0.5) * 0.004;
      const nextRetail = Math.max(
        roundCop(nextWholesale * 1.18),
        roundCop(oldRetail * (1 + retailDelta))
      );

      const wPct = ((nextWholesale - oldWholesale) / oldWholesale) * 100;
      const rPct = ((nextRetail - oldRetail) / oldRetail) * 100;

      if (nextWholesale !== oldWholesale) {
        product.previousWholesalePrice = oldWholesale;
      }
      if (nextRetail !== oldRetail) {
        product.previousRetailPrice = oldRetail;
      }
      product.wholesalePrice = nextWholesale;
      product.retailPrice = nextRetail;
      product.change24hWholesale = Number(
        (product.change24hWholesale + wPct).toFixed(2)
      );
      product.change24hRetail = Number(
        (product.change24hRetail + rPct).toFixed(2)
      );
      if (nextWholesale !== oldWholesale || nextRetail !== oldRetail) {
        product.lastUpdated = new Date().toISOString();
      }

      const lastDaily = product.dailyHistory[product.dailyHistory.length - 1];
      if (lastDaily) {
        lastDaily.wholesale = nextWholesale;
        lastDaily.retail = nextRetail;
      }

      const retailRatio = Math.max(1.16, nextRetail / nextWholesale);
      product.regionalPrices = product.regionalPrices.map((reg) => {
        const microDrift = (Math.random() - 0.5) * 0.0024;
        const nextFactor = Number(
          Math.max(0.85, Math.min(1.22, reg.factor + microDrift)).toFixed(4)
        );
        const regWholesale = roundCop(nextWholesale * nextFactor);
        const hubMeta = COLOMBIA_REGION_HUBS.find(
          (h) => h.regionId === reg.regionId
        );
        const regRetail = Math.max(
          roundCop(regWholesale * 1.15),
          roundCop(
            regWholesale * retailRatio * (hubMeta?.retailSpreadAdjust ?? 1)
          )
        );
        return {
          ...reg,
          factor: nextFactor,
          wholesalePrice: regWholesale,
          retailPrice: regRetail,
        };
      });

      this.broadcast('tick', {
        productId: product.id,
        wholesalePrice: product.wholesalePrice,
        retailPrice: product.retailPrice,
        change24hWholesale: product.change24hWholesale,
        change24hRetail: product.change24hRetail,
        regionalPrices: product.regionalPrices,
        lastUpdated: product.lastUpdated,
      });

      this.evaluateRules(product, oldWholesale, oldRetail);
    }
  }

  private evaluateRules(
    product: AgriculturalProduct,
    oldWholesale: number,
    oldRetail: number
  ) {
    const now = Date.now();
    for (const rule of this.rules) {
      if (!rule.active || rule.productId !== product.id) continue;

      const currentPrice =
        rule.channel === 'mayorista'
          ? product.wholesalePrice
          : product.retailPrice;
      const previousPrice =
        rule.channel === 'mayorista' ? oldWholesale : oldRetail;
      const dayChange =
        rule.channel === 'mayorista'
          ? product.change24hWholesale
          : product.change24hRetail;

      let triggered = false;
      let reason = '';

      if (
        rule.condition === 'below' &&
        currentPrice <= rule.threshold &&
        previousPrice > rule.threshold
      ) {
        triggered = true;
        reason = `Precio ${rule.channel} cruzó por debajo del objetivo ($${rule.threshold.toLocaleString('es-CO')} COP/kg).`;
      } else if (
        rule.condition === 'above' &&
        currentPrice >= rule.threshold &&
        previousPrice < rule.threshold
      ) {
        triggered = true;
        reason = `Precio ${rule.channel} superó el umbral de alerta ($${rule.threshold.toLocaleString('es-CO')} COP/kg).`;
      } else if (
        rule.condition === 'pct_change' &&
        Math.abs(dayChange) >= rule.threshold
      ) {
        const recentSame = this.alerts.find(
          (a) =>
            a.ruleId === rule.id &&
            now - new Date(a.timestamp).getTime() < 45000
        );
        if (!recentSame) {
          triggered = true;
          reason = `Variación diaria en canal ${rule.channel} alcanzó ${dayChange > 0 ? '+' : ''}${dayChange.toFixed(1)}% (umbral ±${rule.threshold}%).`;
        }
      }

      if (triggered) {
        const deltaPct = Number(
          (((currentPrice - previousPrice) / previousPrice) * 100).toFixed(2)
        );
        const evt: MarketAlertEvent = {
          id: `evt-${now}-${Math.random().toString(36).slice(2, 6)}`,
          ruleId: rule.id,
          productId: product.id,
          productName: product.name,
          channel: rule.channel,
          severity:
            rule.condition === 'above' || Math.abs(dayChange) >= 4
              ? 'critical'
              : 'warning',
          title: `Alerta de regla: ${product.name}`,
          message: reason,
          oldPrice: previousPrice,
          newPrice: currentPrice,
          deltaPct,
          timestamp: new Date(now).toISOString(),
          acknowledged: false,
        };
        this.alerts = [evt, ...this.alerts].slice(0, 40);
        this.broadcast('alert', evt);
      }
    }
  }

  public simulateMarketEvent(productId?: string): MarketAlertEvent {
    const product =
      this.products.find((p) => p.id === productId) ??
      this.products[Math.floor(Math.random() * 5)];
    const isDrop = product.seasonStatus === 'en_cosecha';
    const pct = isDrop ? -4.8 : 5.4;

    const oldWholesale = product.wholesalePrice;
    const oldRetail = product.retailPrice;

    product.previousWholesalePrice = oldWholesale;
    product.previousRetailPrice = oldRetail;
    product.wholesalePrice = roundCop(oldWholesale * (1 + pct / 100));
    product.retailPrice = roundCop(oldRetail * (1 + (pct * 0.6) / 100));
    product.change24hWholesale = Number(
      (product.change24hWholesale + pct).toFixed(2)
    );
    product.change24hRetail = Number(
      (product.change24hRetail + pct * 0.6).toFixed(2)
    );
    product.lastUpdated = new Date().toISOString();

    const lastDaily = product.dailyHistory[product.dailyHistory.length - 1];
    if (lastDaily) {
      lastDaily.wholesale = product.wholesalePrice;
      lastDaily.retail = product.retailPrice;
    }

    const simRetailRatio = Math.max(
      1.16,
      product.retailPrice / product.wholesalePrice
    );
    product.regionalPrices = product.regionalPrices.map((reg) => {
      const regWholesale = roundCop(product.wholesalePrice * reg.factor);
      const hubMeta = COLOMBIA_REGION_HUBS.find(
        (h) => h.regionId === reg.regionId
      );
      const regRetail = Math.max(
        roundCop(regWholesale * 1.15),
        roundCop(
          regWholesale * simRetailRatio * (hubMeta?.retailSpreadAdjust ?? 1)
        )
      );
      return {
        ...reg,
        wholesalePrice: regWholesale,
        retailPrice: regRetail,
      };
    });

    this.broadcast('tick', {
      productId: product.id,
      wholesalePrice: product.wholesalePrice,
      retailPrice: product.retailPrice,
      change24hWholesale: product.change24hWholesale,
      change24hRetail: product.change24hRetail,
      regionalPrices: product.regionalPrices,
      lastUpdated: product.lastUpdated,
    });

    const evt: MarketAlertEvent = {
      id: `evt-sim-${Date.now()}`,
      productId: product.id,
      productName: product.name,
      channel: 'mayorista',
      severity: isDrop ? 'warning' : 'critical',
      title: isDrop
        ? `Alto ingreso de carga en central mayorista: ${product.name}`
        : `Presión de oferta en centrales de abasto: ${product.name}`,
      message: isDrop
        ? `Mayor llegada de camiones desde origen reduce la cotización mayorista ${pct}% a $${product.wholesalePrice.toLocaleString('es-CO')} COP/kg.`
        : `Menor despacho por cierre vial eleva el precio mayorista +${pct}% a $${product.wholesalePrice.toLocaleString('es-CO')} COP/kg.`,
      oldPrice: oldWholesale,
      newPrice: product.wholesalePrice,
      deltaPct: pct,
      timestamp: new Date().toISOString(),
      acknowledged: false,
    };

    this.alerts = [evt, ...this.alerts].slice(0, 40);
    this.broadcast('alert', evt);
    return evt;
  }
}

export const marketEngine = new MarketEngine();
