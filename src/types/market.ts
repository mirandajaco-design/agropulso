export type ProductCategory =
  | 'Frutas'
  | 'Hortalizas'
  | 'Granos y Legumbres'
  | 'Tubérculos y Raíces'
  | 'Huevos y Lácteos'
  | 'Carnes y Pollo'
  | 'Pescados'
  | 'Procesados';

export type SeasonStatus =
  | 'en_cosecha'
  | 'proxima_cosecha'
  | 'temporada_baja'
  | 'todo_el_ano';

export type MonthStage = 'pico' | 'cosecha' | 'siembra' | 'reposo' | 'sindato';

export interface HistoricalPoint {
  date: string;
  label: string;
  wholesale: number;
  retail: number;
  seasonalAvgWholesale: number;
}

export interface QualityMetric {
  label: string;
  value: string;
}

export interface ProductCharacteristics {
  botanicalName: string;
  originRegions: string[];
  caliber: string;
  qualityMetrics: QualityMetric[];
  storageTemp: string;
  humidity: string;
  shelfLife: string;
  flavorProfile: string;
  buyerTipWholesale: string;
  buyerTipRetail: string;
  origenNota?: string;
}

export interface IndividualUnitSpec {
  label: string;
  avgGrams: number;
}

export interface HighlightNutrient {
  name: string;
  amount: string;
}

export type ColombiaRegionId =
  | 'bogota'
  | 'medellin'
  | 'cali'
  | 'barranquilla'
  | 'bucaramanga'
  | 'pereira';

export interface RegionalPriceEntry {
  regionId: ColombiaRegionId;
  city: string;
  marketName: string;
  department: string;
  wholesalePrice: number;
  retailPrice: number;
  supplyLevel: 'Alta' | 'Media' | 'Baja';
  isOriginHub: boolean;
  factor: number;
  verified?: boolean;
  sipsaMarket?: string;
  sipsaMin?: number;
  sipsaMax?: number;
  sipsaTend?: string;
}

export interface NutritionalInfo {
  servingBasis: string;
  caloriesKcal: number;
  proteinG: number;
  carbsG: number;
  fiberG: number | null;
  fatG: number;
  highlightNutrients: HighlightNutrient[];
  nutritionalSummary: string;
  sinDato?: boolean;
  fuente?: string;
}

export interface AgriculturalProduct {
  id: string;
  name: string;
  variety: string;
  category: ProductCategory;
  imageUrl?: string;
  accentHex: string;
  wholesalePrice: number;
  retailPrice: number;
  previousWholesalePrice: number;
  previousRetailPrice: number;
  wholesaleMinUnit: string;
  wholesalePackKg: number;
  retailUnit: string;
  individualUnit: IndividualUnitSpec | null;
  nutrition: NutritionalInfo;
  regionalPrices: RegionalPriceEntry[];
  change24hWholesale: number;
  change24hRetail: number;
  change30dWholesale: number;
  change30dRetail: number;
  historicalAvgWholesale: number;
  historicalAvgRetail: number;
  seasonStatus: SeasonStatus;
  seasonWindow: string;
  upcomingEstimate: string | null;
  supplyVolumeIndex: number; // 0-100 availability index
  monthlyCalendar: MonthStage[]; // 12 items (Ene..Dic)
  characteristics: ProductCharacteristics;
  dailyHistory: HistoricalPoint[]; // last 30 days
  monthlyHistory: HistoricalPoint[]; // last 36 months
  lastUpdated: string;
  verified?: boolean;
  source?: string | null;
  sipsaName?: string | null;
  realHistory?: boolean;
  historyNota?: string;
  fichaBasica?: boolean;
  sinCalendario?: boolean;
  tiendas?: { tienda: string; nombre: string; empaque: string; precio: number; porKg: number | null; unidades: number | null; fecha: string; url: string; promo?: boolean; ciudad?: string; mayor?: number | null; mayorPorKg?: number | null; mayorDesde?: string | null }[];
  sipsaDiario?: { fecha: string; ciudades: { ciudad: string; precio: number; var: number | null }[] } | null;
  corabastos?: { nombre: string; empaque: string; extra: number; primera: number; porKg: number | null; variacion: string; cant: number } | null;
  historyCity?: string | null;
}

export type MarketSector = 'mayorista' | 'tendero' | 'consumidor';

export type AlertChannel = 'mayorista' | 'consumidor';
export type AlertCondition = 'above' | 'below' | 'pct_change';

export interface AlertRule {
  id: string;
  productId: string;
  productName: string;
  channel: AlertChannel;
  condition: AlertCondition;
  threshold: number;
  active: boolean;
  createdAt: string;
}

export interface MarketAlertEvent {
  id: string;
  ruleId?: string;
  productId: string;
  productName: string;
  channel: AlertChannel;
  severity: 'info' | 'warning' | 'critical';
  kind?: 'price' | 'freshness';
  emailRecipient?: string;
  title: string;
  message: string;
  oldPrice: number;
  newPrice: number;
  deltaPct: number;
  timestamp: string;
  acknowledged: boolean;
}

export type ConsumerListUnit = 'libra' | 'kg' | 'unidad';

export interface ConsumerListItem {
  productId: string;
  selected: boolean;
  quantity: number;
  unit: ConsumerListUnit;
  purchasedAt: string | null; // YYYY-MM-DD
  consumed: boolean;
  freshnessAlertSent: boolean;
  freshnessAlertSentAt: string | null;
}

export interface FreshnessNotificationPrefs {
  notifyApp: boolean;
  notifyEmail: boolean;
  email: string;
  daysBeforeExpiry: number | null;
  oncePerProduct: boolean;
  skipLongShelfLife: boolean;
}

export interface PriceTickPayload {
  productId: string;
  wholesalePrice: number;
  retailPrice: number;
  change24hWholesale: number;
  change24hRetail: number;
  regionalPrices?: RegionalPriceEntry[];
  lastUpdated: string;
}

