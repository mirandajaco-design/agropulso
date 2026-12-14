import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SEMANA_SIPSA, FECHA_DIARIO } from './utils/fechasDatos.ts';
import type { User } from 'firebase/auth';
import {
  Bell,
  BellPlus,
  BookOpen,
  Cloud,
  LayoutGrid,
  LogOut,
  MapPinned,
  Play,
  RefreshCw,
  ShoppingBasket,
  Sprout,
  TrendingUp,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  AgriculturalProduct,
  AlertChannel,
  AlertCondition,
  AlertRule,
  ConsumerListItem,
  FreshnessNotificationPrefs,
  MarketAlertEvent,
  MarketSector,
  PriceTickPayload,
} from './types/market.ts';
import { formatCurrency, formatPct, pricePerPound } from './utils/formatters.ts';
import {
  DEFAULT_FRESHNESS_PREFS,
  computeDaysBetween,
  getTodayIsoDate,
  normalizeFreshnessPrefs,
  parseShelfLifeInfo,
} from './utils/freshness.ts';
import { SECTOR_THEME } from './utils/sectorTheme.ts';
import { Portada } from './components/Portada.tsx';
import { FuenteBanner, PaisView, SelectorPais, type PaisId } from './components/PaisView.tsx';
import { LogoFique } from './components/LogoFique.tsx';
import type { HealthyRecipe } from './data/healthyRecipes.ts';
import {
  deleteCloudFavoriteRecipe,
  deleteCloudMarketListItem,
  ensureCloudUserProfile,
  signInWithGoogle,
  signOutGoogle,
  subscribeAuthState,
  subscribeCloudFavoriteRecipes,
  subscribeCloudMarketList,
  subscribeCloudUserProfile,
  updateCloudUserProfile,
  upsertCloudFavoriteRecipe,
  upsertCloudMarketListItem,
  type StoredFavoriteRecipe,
} from './lib/firebase.ts';
import { PriceDashboardView } from './components/PriceDashboardView.tsx';
import { type LiveTickMovement } from './components/MarketMovementSection.tsx';
import { HistoricalTrendsView } from './components/HistoricalTrendsView.tsx';
import { SeasonalHarvestView } from './components/SeasonalHarvestView.tsx';
import { RealtimeAlertsView } from './components/RealtimeAlertsView.tsx';
import { RegionalGapsView } from './components/RegionalGapsView.tsx';
import { GlossaryView } from './components/GlossaryView.tsx';
import { ProductDetailDrawer } from './components/ProductDetailDrawer.tsx';
import { MarketListView } from './components/MarketListView.tsx';
import { AlertRuleModal } from './components/AlertRuleModal.tsx';
import { LaVacheIntro } from './components/LaVacheIntro.tsx';
import { LaVacheLogo } from './components/LaVacheLogo.tsx';
import {
  MinimizeWindowButton,
  useWindowMinimized,
} from './components/WindowControls.tsx';

type NavTab =
  | 'dashboard'
  | 'trends'
  | 'regions'
  | 'seasons'
  | 'alerts'
  | 'glossary'
  | 'marketList';

const PORTADA: Record<NavTab, { desc: string; img: string }> = {
  dashboard: { desc: 'Lo que cuesta hoy cada producto en la central y en la plaza, frente a frente.', img: 'mandarina-arrayana' },
  trends: { desc: 'Cómo se ha movido el precio mes a mes, y qué tan lejos está de su promedio de temporada.', img: 'platano-harton' },
  regions: { desc: '¿A cómo está el mismo producto en Bogotá, Medellín, Cali, Barranquilla, Bucaramanga y Pereira? Mira dónde sale más barato y dónde más caro.', img: 'papa-pastusa' },
  seasons: { desc: 'Qué está en cosecha, qué viene y qué escasea, según el calendario de la tierra.', img: 'maiz-amarillo' },
  alerts: { desc: 'Avisos cuando un precio cruza el umbral que tú defines.', img: 'limon-tahiti' },
  glossary: { desc: 'Las palabras del mercado: empaques, calidades, fletes y medidas.', img: 'cilantro-fresco' },
  marketList: { desc: 'Tu lista de mercado con lo que cuesta y cuánto dura fresco cada producto.', img: 'banano-uraba' },
};

const FAVORITE_RECIPES_STORAGE_KEY = 'agropulso_favorite_recipes_v1';
const MARKET_CACHE_STORAGE_KEY = 'agropulso_market_cache_v1';

interface LastSeenPriceItem {
  id: string;
  name: string;
  category: string;
  wholesalePrice: number;
  retailPrice: number;
  previousWholesalePrice: number;
  previousRetailPrice: number;
  change24hWholesale: number;
  change24hRetail: number;
  lastUpdated: string;
}

interface LastSeenPriceSummary {
  cachedAt: string;
  serverTime: string;
  productCount: number;
  avgWholesaleKg: number;
  avgRetailKg: number;
  highlights: LastSeenPriceItem[];
  products: AgriculturalProduct[];
  rules: AlertRule[];
  alerts: MarketAlertEvent[];
}

function buildLastSeenSummary(
  products: AgriculturalProduct[],
  rules: AlertRule[],
  alerts: MarketAlertEvent[],
  serverTime: string,
  focusProductId?: string
): LastSeenPriceSummary {
  const count = products.length;
  const avgWholesaleKg =
    count > 0
      ? Math.round(
          products.reduce((acc, p) => acc + p.wholesalePrice, 0) / count
        )
      : 0;
  const avgRetailKg =
    count > 0
      ? Math.round(
          products.reduce((acc, p) => acc + p.retailPrice, 0) / count
        )
      : 0;

  const ordered = [...products];
  if (focusProductId) {
    ordered.sort((a, b) =>
      a.id === focusProductId ? -1 : b.id === focusProductId ? 1 : 0
    );
  }

  const highlights: LastSeenPriceItem[] = ordered.slice(0, 6).map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    wholesalePrice: p.wholesalePrice,
    retailPrice: p.retailPrice,
    previousWholesalePrice: p.previousWholesalePrice,
    previousRetailPrice: p.previousRetailPrice,
    change24hWholesale: p.change24hWholesale,
    change24hRetail: p.change24hRetail,
    lastUpdated: p.lastUpdated,
  }));

  return {
    cachedAt: new Date().toISOString(),
    serverTime,
    productCount: count,
    avgWholesaleKg,
    avgRetailKg,
    highlights,
    products,
    rules,
    alerts,
  };
}

function readCachedMarketSummary(): LastSeenPriceSummary | null {
  try {
    const raw = window.localStorage.getItem(MARKET_CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastSeenPriceSummary>;
    if (
      !parsed ||
      typeof parsed.cachedAt !== 'string' ||
      !Array.isArray(parsed.highlights)
    ) {
      return null;
    }
    return {
      cachedAt: parsed.cachedAt,
      serverTime: parsed.serverTime || parsed.cachedAt,
      productCount:
        typeof parsed.productCount === 'number'
          ? parsed.productCount
          : Array.isArray(parsed.products)
            ? parsed.products.length
            : parsed.highlights.length,
      avgWholesaleKg:
        typeof parsed.avgWholesaleKg === 'number' ? parsed.avgWholesaleKg : 0,
      avgRetailKg:
        typeof parsed.avgRetailKg === 'number' ? parsed.avgRetailKg : 0,
      highlights: parsed.highlights,
      products: Array.isArray(parsed.products) ? parsed.products : [],
      rules: Array.isArray(parsed.rules) ? parsed.rules : [],
      alerts: Array.isArray(parsed.alerts) ? parsed.alerts : [],
    };
  } catch {
    return null;
  }
}

function persistCachedMarketSummary(summary: LastSeenPriceSummary) {
  try {
    window.localStorage.setItem(
      MARKET_CACHE_STORAGE_KEY,
      JSON.stringify(summary)
    );
  } catch {
    // Fallback if storage quota is tight: save compact price summary without full histories
    try {
      const compact: LastSeenPriceSummary = {
        ...summary,
        products: [],
        rules: [],
        alerts: [],
      };
      window.localStorage.setItem(
        MARKET_CACHE_STORAGE_KEY,
        JSON.stringify(compact)
      );
    } catch {
      // Ignore storage access errors
    }
  }
}

const NAV_ITEMS: Array<{
  id: NavTab;
  number: string;
  label: string;
  mobileLabel: string;
  breadcrumb: string;
  iconTileClass: string;
  headerPillClass: string;
  headerBorderClass: string;
  sidebarActiveClass: string;
  mobileActiveTextClass: string;
  mobileActiveBarClass: string;
}> = [
  {
    id: 'dashboard',
    number: '01',
    label: 'Tablero de Precios',
    mobileLabel: 'Precios',
    breadcrumb: 'Tablero de Precios',
    iconTileClass: 'bg-teal-600 text-white shadow-sm shadow-teal-600/20',
    headerPillClass: 'bg-teal-50 text-teal-800 border-teal-200',
    headerBorderClass: 'border-b-2 border-b-teal-500',
    sidebarActiveClass:
      'ap-nav-active bg-teal-50/90 text-teal-950 border-l-4 border-l-transparent shadow-xs',
    mobileActiveTextClass: 'text-teal-700 font-semibold',
    mobileActiveBarClass: 'bg-teal-600',
  },
  {
    id: 'trends',
    number: '02',
    label: 'Tendencias Históricas',
    mobileLabel: 'Tendencias',
    breadcrumb: 'Tendencias Históricas',
    iconTileClass: 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20',
    headerPillClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    headerBorderClass: 'border-b-2 border-b-indigo-500',
    sidebarActiveClass:
      'ap-nav-active bg-indigo-50/90 text-indigo-950 border-l-4 border-l-transparent shadow-xs',
    mobileActiveTextClass: 'text-indigo-700 font-semibold',
    mobileActiveBarClass: 'bg-indigo-600',
  },
  {
    id: 'regions',
    number: '03',
    label: 'Precios por ciudad',
    mobileLabel: 'Ciudades',
    breadcrumb: 'Precios por ciudad',
    iconTileClass: 'bg-cyan-600 text-white shadow-sm shadow-cyan-600/20',
    headerPillClass: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    headerBorderClass: 'border-b-2 border-b-cyan-500',
    sidebarActiveClass:
      'ap-nav-active bg-cyan-50/90 text-cyan-950 border-l-4 border-l-transparent shadow-xs',
    mobileActiveTextClass: 'text-cyan-700 font-semibold',
    mobileActiveBarClass: 'bg-cyan-600',
  },
  {
    id: 'marketList',
    number: '04',
    label: 'Lista de Mercado',
    mobileLabel: 'Lista',
    breadcrumb: 'Lista de Mercado y Frescura',
    iconTileClass: 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20',
    headerPillClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    headerBorderClass: 'border-b-2 border-b-emerald-500',
    sidebarActiveClass:
      'ap-nav-active bg-emerald-50/90 text-emerald-950 border-l-4 border-l-transparent shadow-xs',
    mobileActiveTextClass: 'text-emerald-700 font-semibold',
    mobileActiveBarClass: 'bg-emerald-600',
  },
  {
    id: 'seasons',
    number: '05',
    label: 'Cosechas y Temporada',
    mobileLabel: 'Cosechas',
    breadcrumb: 'Cosechas y Temporada',
    iconTileClass: 'bg-lime-600 text-white shadow-sm shadow-lime-600/20',
    headerPillClass: 'bg-lime-50 text-lime-800 border-lime-200',
    headerBorderClass: 'border-b-2 border-b-lime-500',
    sidebarActiveClass:
      'ap-nav-active bg-lime-50/90 text-lime-950 border-l-4 border-l-transparent shadow-xs',
    mobileActiveTextClass: 'text-lime-700 font-semibold',
    mobileActiveBarClass: 'bg-lime-600',
  },
  {
    id: 'alerts',
    number: '06',
    label: 'Alertas en Tiempo Real',
    mobileLabel: 'Alertas',
    breadcrumb: 'Alertas en Tiempo Real',
    iconTileClass: 'bg-rose-600 text-white shadow-sm shadow-rose-600/20',
    headerPillClass: 'bg-rose-50 text-rose-800 border-rose-200',
    headerBorderClass: 'border-b-2 border-b-rose-500',
    sidebarActiveClass:
      'ap-nav-active bg-rose-50/90 text-rose-950 border-l-4 border-l-transparent shadow-xs',
    mobileActiveTextClass: 'text-rose-700 font-semibold',
    mobileActiveBarClass: 'bg-rose-600',
  },
  {
    id: 'glossary',
    number: '07',
    label: 'Diccionario Agrícola',
    mobileLabel: 'Glosario',
    breadcrumb: 'Diccionario de Términos Agrícolas',
    iconTileClass: 'bg-violet-600 text-white shadow-sm shadow-violet-600/20',
    headerPillClass: 'bg-violet-50 text-violet-800 border-violet-200',
    headerBorderClass: 'border-b-2 border-b-violet-500',
    sidebarActiveClass:
      'ap-nav-active bg-violet-50/90 text-violet-950 border-l-4 border-l-transparent shadow-xs',
    mobileActiveTextClass: 'text-violet-700 font-semibold',
    mobileActiveBarClass: 'bg-violet-600',
  },
];

function GoogleBadgeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

export default function App() {
  const [showIntro, setShowIntro] = useState(true);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [pais, setPais] = useState<PaisId>('CO');
  const [mobileSectorMin, toggleMobileSectorMin] = useWindowMinimized('mobile_sector_bar');
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [sector, setSector] = useState<MarketSector>(() => {
    try {
      const saved = window.localStorage.getItem('agropulso_sector');
      if (saved === 'mayorista' || saved === 'tendero' || saved === 'consumidor') {
        return saved;
      }
    } catch {
      // Ignore storage access errors
    }
    return 'mayorista';
  });

  const handleSelectModule = useCallback((tab: NavTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Indicador de pestaña: se desliza hasta la pestaña activa (260 ms, ease-out)
  useEffect(() => {
    const place = () => {
      const tab = document.querySelector<HTMLElement>(`.ap-tab[data-tab="${activeTab}"]`);
      const bar = document.querySelector<HTMLElement>('.ap-tab-indicador');
      if (!tab || !bar) return;
      bar.style.width = `${tab.offsetWidth}px`;
      bar.style.transform = `translateX(${tab.offsetLeft}px)`;
      bar.style.opacity = '1';
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [activeTab]);

  // Atajos de teclado: 1–7 cambian de módulo, / enfoca la búsqueda, N abre una nueva alerta
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (document.querySelector('[role="dialog"], .fixed.inset-0.z-50')) return;
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= NAV_ITEMS.length) {
        e.preventDefault();
        handleSelectModule(NAV_ITEMS[n - 1].id);
      } else if (e.key === '/') {
        const input = document.querySelector<HTMLInputElement>('input[type="search"], input[placeholder^="Buscar"]');
        if (input) { e.preventDefault(); input.focus(); }
      } else if (e.key === 'n' || e.key === 'N') {
        const btn = document.querySelector<HTMLButtonElement>('[data-shortcut="new-alert"]');
        if (btn) { e.preventDefault(); btn.click(); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleSelectModule]);

  const [products, setProducts] = useState<AgriculturalProduct[]>([]);
  const [rules, setRules] = useState<AlertRule[]>([]);
  const [alerts, setAlerts] = useState<MarketAlertEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [usingCachedSnapshot, setUsingCachedSnapshot] = useState(false);
  const [lastSeenPriceSummary, setLastSeenPriceSummary] =
    useState<LastSeenPriceSummary | null>(() => readCachedMarketSummary());

  const [streamConnected, setStreamConnected] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string>('');

  const [selectedProductId, setSelectedProductId] = useState<string>('aguacate-hass');
  const [inspectedProductId, setInspectedProductId] = useState<string | null>(null);
  const [alertModalOpen, setAlertModalOpen] = useState(false);
  const [alertModalProduct, setAlertModalProduct] =
    useState<AgriculturalProduct | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [liveToastAlert, setLiveToastAlert] = useState<MarketAlertEvent | null>(
    null
  );
  const [recentMovements, setRecentMovements] = useState<LiveTickMovement[]>([]);

  const [plannedDate, setPlannedDate] = useState<string>(() => {
    try {
      const saved = window.localStorage.getItem('agropulso_planned_date');
      if (saved) return saved;
    } catch {
      // Ignore storage access errors
    }
    return getTodayIsoDate();
  });

  const [freshnessPrefs, setFreshnessPrefs] =
    useState<FreshnessNotificationPrefs>(() => {
      try {
        const raw = window.localStorage.getItem('agropulso_freshness_prefs_v1');
        if (raw) {
          return normalizeFreshnessPrefs(
            JSON.parse(raw) as Partial<FreshnessNotificationPrefs>
          );
        }
      } catch {
        // Ignore storage access errors
      }
      return DEFAULT_FRESHNESS_PREFS;
    });

  const [marketList, setMarketList] = useState<ConsumerListItem[]>(() => {
    try {
      const raw = window.localStorage.getItem('agropulso_consumer_list_v1');
      if (raw) {
        return JSON.parse(raw) as ConsumerListItem[];
      }
    } catch {
      // Ignore storage access errors
    }
    return [];
  });

  const [favoriteRecipes, setFavoriteRecipes] = useState<StoredFavoriteRecipe[]>(
    () => {
      try {
        const raw = window.localStorage.getItem(FAVORITE_RECIPES_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          return Array.isArray(parsed) ? (parsed as StoredFavoriteRecipe[]) : [];
        }
      } catch {
        // Ignore storage access errors
      }
      return [];
    }
  );

  const latestLocalDefaultsRef = useRef({
    sector,
    plannedDate,
    freshnessPrefs,
  });
  latestLocalDefaultsRef.current = {
    sector,
    plannedDate,
    freshnessPrefs,
  };

  useEffect(() => {
    const unsubscribe = subscribeAuthState((user) => {
      setAuthUser(user);
      setAuthReady(true);
      setAuthError(null);
      if (user) {
        void ensureCloudUserProfile(user, latestLocalDefaultsRef.current).catch(
          (err) => {
            console.error(err);
          }
        );
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!authReady || !authUser) return;

    const unsubProfile = subscribeCloudUserProfile(authUser.uid, (profile) => {
      if (!profile) return;
      if (
        profile.sector === 'mayorista' ||
        profile.sector === 'tendero' ||
        profile.sector === 'consumidor'
      ) {
        setSector(profile.sector);
        try {
          window.localStorage.setItem('agropulso_sector', profile.sector);
        } catch {
          // Ignore storage error
        }
      }
      if (profile.plannedDate) {
        setPlannedDate(profile.plannedDate);
        try {
          window.localStorage.setItem('agropulso_planned_date', profile.plannedDate);
        } catch {
          // Ignore storage error
        }
      }
      if (profile.freshnessPrefs) {
        const normalized = normalizeFreshnessPrefs(profile.freshnessPrefs);
        setFreshnessPrefs(normalized);
        try {
          window.localStorage.setItem(
            'agropulso_freshness_prefs_v1',
            JSON.stringify(normalized)
          );
        } catch {
          // Ignore storage error
        }
      }
    });

    const unsubList = subscribeCloudMarketList(authUser.uid, (cloudList) => {
      setMarketList(cloudList);
      try {
        window.localStorage.setItem(
          'agropulso_consumer_list_v1',
          JSON.stringify(cloudList)
        );
      } catch {
        // Ignore storage error
      }
    });

    const unsubFavs = subscribeCloudFavoriteRecipes(
      authUser.uid,
      (cloudFavs) => {
        setFavoriteRecipes(cloudFavs);
        try {
          window.localStorage.setItem(
            FAVORITE_RECIPES_STORAGE_KEY,
            JSON.stringify(cloudFavs)
          );
        } catch {
          // Ignore storage error
        }
      }
    );

    return () => {
      unsubProfile();
      unsubList();
      unsubFavs();
    };
  }, [authReady, authUser]);

  const handleGoogleSignIn = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('No fue posible completar el ingreso con Google.');
      }
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const handleGoogleSignOut = useCallback(async () => {
    setAuthLoading(true);
    try {
      await signOutGoogle();
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const handleSectorChange = useCallback(
    (next: MarketSector) => {
      setSector(next);
      try {
        window.localStorage.setItem('agropulso_sector', next);
      } catch {
        // Ignore storage access errors
      }
      if (authUser) {
        void updateCloudUserProfile(authUser.uid, { sector: next }).catch(
          console.error
        );
      }
    },
    [authUser]
  );

  const handlePlannedDateChange = useCallback(
    (nextDate: string) => {
      setPlannedDate(nextDate);
      try {
        window.localStorage.setItem('agropulso_planned_date', nextDate);
      } catch {
        // Ignore storage access errors
      }
      if (authUser) {
        void updateCloudUserProfile(authUser.uid, {
          plannedDate: nextDate,
        }).catch(console.error);
      }
    },
    [authUser]
  );

  const handleUpdateFreshnessPrefs = useCallback(
    (next: FreshnessNotificationPrefs) => {
      setFreshnessPrefs(next);
      try {
        window.localStorage.setItem(
          'agropulso_freshness_prefs_v1',
          JSON.stringify(next)
        );
      } catch {
        // Ignore storage access errors
      }
      if (authUser) {
        void updateCloudUserProfile(authUser.uid, {
          freshnessPrefs: next,
        }).catch(console.error);
      }
    },
    [authUser]
  );

  const persistMarketList = useCallback((next: ConsumerListItem[]) => {
    try {
      window.localStorage.setItem(
        'agropulso_consumer_list_v1',
        JSON.stringify(next)
      );
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const handleToggleListItem = useCallback(
    (productId: string) => {
      setMarketList((prev) => {
        const existing = prev.find((item) => item.productId === productId);
        let targetItem: ConsumerListItem;
        let next: ConsumerListItem[];
        if (existing) {
          targetItem = { ...existing, selected: !existing.selected };
          next = prev.map((item) =>
            item.productId === productId ? targetItem : item
          );
        } else {
          targetItem = {
            productId,
            selected: true,
            quantity: 1,
            unit: 'libra',
            purchasedAt: null,
            consumed: false,
            freshnessAlertSent: false,
            freshnessAlertSentAt: null,
          };
          next = [...prev, targetItem];
        }
        persistMarketList(next);
        if (authUser) {
          void upsertCloudMarketListItem(authUser.uid, targetItem).catch(
            console.error
          );
        }
        return next;
      });
    },
    [persistMarketList, authUser]
  );

  const handleUpdateListItem = useCallback(
    (productId: string, patch: Partial<ConsumerListItem>) => {
      setMarketList((prev) => {
        const existing = prev.find((item) => item.productId === productId);
        let updatedItem: ConsumerListItem;
        let next: ConsumerListItem[];
        if (existing) {
          const purchaseChanged =
            patch.purchasedAt !== undefined &&
            patch.purchasedAt !== existing.purchasedAt;
          updatedItem = {
            ...existing,
            ...patch,
            ...(purchaseChanged
              ? { freshnessAlertSent: false, freshnessAlertSentAt: null }
              : {}),
          };
          next = prev.map((item) =>
            item.productId === productId ? updatedItem : item
          );
        } else {
          updatedItem = {
            productId,
            selected: true,
            quantity: 1,
            unit: 'libra',
            purchasedAt: null,
            consumed: false,
            freshnessAlertSent: false,
            freshnessAlertSentAt: null,
            ...patch,
          };
          next = [...prev, updatedItem];
        }
        persistMarketList(next);
        if (authUser) {
          void upsertCloudMarketListItem(authUser.uid, updatedItem).catch(
            console.error
          );
        }
        return next;
      });
    },
    [persistMarketList, authUser]
  );

  const handleAddSeasonalBasket = useCallback(
    (productIds: string[]) => {
      setMarketList((prev) => {
        const map = new Map(prev.map((i) => [i.productId, i]));
        const changedItems: ConsumerListItem[] = [];
        for (const id of productIds) {
          const existing = map.get(id);
          const updated = existing
            ? { ...existing, selected: true }
            : {
                productId: id,
                selected: true,
                quantity: 1,
                unit: 'libra' as const,
                purchasedAt: null,
                consumed: false,
                freshnessAlertSent: false,
                freshnessAlertSentAt: null,
              };
          map.set(id, updated);
          changedItems.push(updated);
        }
        const next = [...map.values()];
        persistMarketList(next);
        if (authUser) {
          changedItems.forEach((item) => {
            void upsertCloudMarketListItem(authUser.uid, item).catch(
              console.error
            );
          });
        }
        return next;
      });
    },
    [persistMarketList, authUser]
  );

  const handleClearList = useCallback(() => {
    setMarketList((prev) => {
      const next = prev
        .map((item) => ({ ...item, selected: false }))
        .filter((item) => Boolean(item.purchasedAt) && !item.consumed);
      persistMarketList(next);
      if (authUser) {
        const nextIds = new Set(next.map((i) => i.productId));
        prev.forEach((oldItem) => {
          if (!nextIds.has(oldItem.productId)) {
            void deleteCloudMarketListItem(
              authUser.uid,
              oldItem.productId
            ).catch(console.error);
          } else {
            const matched = next.find((n) => n.productId === oldItem.productId);
            if (matched) {
              void upsertCloudMarketListItem(authUser.uid, matched).catch(
                console.error
              );
            }
          }
        });
      }
      return next;
    });
  }, [persistMarketList, authUser]);

  const handleToggleFavoriteRecipe = useCallback(
    (productId: string, productName: string, recipe: HealthyRecipe) => {
      const key = `${productId}::${recipe.title}`;
      setFavoriteRecipes((prev) => {
        const exists = prev.some((f) => f.recipeKey === key);
        let next: StoredFavoriteRecipe[];
        if (exists) {
          next = prev.filter((f) => f.recipeKey !== key);
          if (authUser) {
            void deleteCloudFavoriteRecipe(authUser.uid, key).catch(
              console.error
            );
          }
        } else {
          const entry: StoredFavoriteRecipe = {
            recipeKey: key,
            productId,
            productName,
            recipe,
            savedAt: new Date().toISOString(),
          };
          next = [entry, ...prev];
          if (authUser) {
            void upsertCloudFavoriteRecipe(authUser.uid, entry).catch(
              console.error
            );
          }
        }
        try {
          window.localStorage.setItem(
            FAVORITE_RECIPES_STORAGE_KEY,
            JSON.stringify(next)
          );
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    [authUser]
  );

  const latestMarketStateRef = useRef({
    products,
    rules,
    alerts,
    selectedProductId,
    lastSeenPriceSummary,
  });
  latestMarketStateRef.current = {
    products,
    rules,
    alerts,
    selectedProductId,
    lastSeenPriceSummary,
  };

  const saveCurrentPriceSummaryToCache = useCallback(
    (
      nextProducts: AgriculturalProduct[],
      nextRules: AlertRule[],
      nextAlerts: MarketAlertEvent[],
      serverTimeIso: string
    ) => {
      if (nextProducts.length === 0) return null;
      const summary = buildLastSeenSummary(
        nextProducts,
        nextRules,
        nextAlerts,
        serverTimeIso,
        latestMarketStateRef.current.selectedProductId
      );
      setLastSeenPriceSummary(summary);
      persistCachedMarketSummary(summary);
      return summary;
    },
    []
  );

  const fetchMarketSnapshot = useCallback(async () => {
    setLoading((prev) =>
      latestMarketStateRef.current.products.length === 0 ? true : prev
    );
    setLoadError(null);
    try {
      const res = await fetch('/api/market');
      if (!res.ok) {
        throw new Error(`Error del servidor (${res.status})`);
      }
      const data = (await res.json()) as {
        products: AgriculturalProduct[];
        rules: AlertRule[];
        alerts: MarketAlertEvent[];
        serverTime: string;
      };
      setProducts(data.products);
      setRules(data.rules);
      setAlerts(data.alerts);
      setUsingCachedSnapshot(false);
      setIsOnline(true);
      setLastSyncTime(
        new Date(data.serverTime).toLocaleTimeString('es-CO', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
      saveCurrentPriceSummaryToCache(
        data.products,
        data.rules,
        data.alerts,
        data.serverTime
      );
      if (data.products.length > 0) {
        setSelectedProductId((prev) =>
          data.products.some((p) => p.id === prev) ? prev : data.products[0].id
        );
      }
    } catch (err) {
      const errMessage =
        err instanceof Error
          ? err.message
          : 'No se pudo cargar la información del mercado.';
      const current = latestMarketStateRef.current;

      if (current.products.length > 0) {
        saveCurrentPriceSummaryToCache(
          current.products,
          current.rules,
          current.alerts,
          new Date().toISOString()
        );
        setUsingCachedSnapshot(true);
        setLoadError(null);
      } else {
        const cached =
          current.lastSeenPriceSummary ?? readCachedMarketSummary();
        if (cached && cached.products.length > 0) {
          setProducts(cached.products);
          setRules(cached.rules);
          setAlerts(cached.alerts);
          setLastSeenPriceSummary(cached);
          setLastSyncTime(
            new Date(cached.cachedAt).toLocaleTimeString('es-CO', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })
          );
          setUsingCachedSnapshot(true);
          setLoadError(null);
        } else {
          if (cached) {
            setLastSeenPriceSummary(cached);
          }
          setLoadError(errMessage);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [saveCurrentPriceSummaryToCache]);

  // Monitor browser online/offline state and preserve last-seen price summary
  useEffect(() => {
    const handleOffline = () => {
      setIsOnline(false);
      setStreamConnected(false);
      const current = latestMarketStateRef.current;
      if (current.products.length > 0) {
        saveCurrentPriceSummaryToCache(
          current.products,
          current.rules,
          current.alerts,
          new Date().toISOString()
        );
        setUsingCachedSnapshot(true);
      } else {
        const cached =
          current.lastSeenPriceSummary ?? readCachedMarketSummary();
        if (cached && cached.products.length > 0) {
          setProducts(cached.products);
          setRules(cached.rules);
          setAlerts(cached.alerts);
          setLastSeenPriceSummary(cached);
          setUsingCachedSnapshot(true);
          setLoadError(null);
        }
      }
    };

    const handleOnline = () => {
      setIsOnline(true);
      void fetchMarketSnapshot();
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [fetchMarketSnapshot, saveCurrentPriceSummaryToCache]);

  // Keep cached price summary refreshed periodically as live ticks arrive
  useEffect(() => {
    if (products.length === 0 || usingCachedSnapshot) return;
    const timer = window.setTimeout(() => {
      saveCurrentPriceSummaryToCache(
        products,
        rules,
        alerts,
        new Date().toISOString()
      );
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [
    products,
    rules,
    alerts,
    usingCachedSnapshot,
    saveCurrentPriceSummaryToCache,
  ]);

  // Initial load + SSE subscription
  useEffect(() => {
    void fetchMarketSnapshot();

    const eventSource = new EventSource('/api/stream');

    eventSource.addEventListener('connected', () => {
      setStreamConnected(true);
      setUsingCachedSnapshot(false);
    });

    eventSource.addEventListener('tick', (event) => {
      const tick = JSON.parse((event as MessageEvent).data) as PriceTickPayload;
      setStreamConnected(true);
      setUsingCachedSnapshot(false);
      const formattedTime = new Date(tick.lastUpdated).toLocaleTimeString(
        'es-CO',
        {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }
      );
      setLastSyncTime(formattedTime);

      setProducts((prev) => {
        let recordedMove: LiveTickMovement | null = null;
        const nextList = prev.map((item) => {
          if (item.id !== tick.productId) return item;
            if (item.wholesalePrice !== tick.wholesalePrice) {
              const deltaPct =
                item.wholesalePrice > 0
                  ? ((tick.wholesalePrice - item.wholesalePrice) /
                      item.wholesalePrice) *
                    100
                  : 0;
              recordedMove = {
                id: `${tick.productId}-${tick.lastUpdated}`,
                productId: item.id,
                productName: item.name,
                oldWholesale: item.wholesalePrice,
                newWholesale: tick.wholesalePrice,
                deltaPct,
                timestamp: formattedTime,
                timestampIso: tick.lastUpdated,
              };
            }
            const updatedDaily = [...item.dailyHistory];
            if (updatedDaily.length > 0) {
              const last = updatedDaily[updatedDaily.length - 1];
              updatedDaily[updatedDaily.length - 1] = {
                ...last,
                wholesale: tick.wholesalePrice,
                retail: tick.retailPrice,
              };
            }
            const wholesaleChanged = item.wholesalePrice !== tick.wholesalePrice;
            const retailChanged = item.retailPrice !== tick.retailPrice;
            return {
              ...item,
              previousWholesalePrice: wholesaleChanged
                ? item.wholesalePrice
                : item.previousWholesalePrice,
              previousRetailPrice: retailChanged
                ? item.retailPrice
                : item.previousRetailPrice,
              wholesalePrice: tick.wholesalePrice,
              retailPrice: tick.retailPrice,
              change24hWholesale: tick.change24hWholesale,
              change24hRetail: tick.change24hRetail,
              ...(tick.regionalPrices
                ? { regionalPrices: tick.regionalPrices }
                : {}),
              lastUpdated:
                wholesaleChanged || retailChanged
                  ? tick.lastUpdated
                  : item.lastUpdated,
              dailyHistory: updatedDaily,
            };
        });
        if (recordedMove) {
          const mv = recordedMove;
          setRecentMovements((curr) => [mv, ...curr].slice(0, 14));
        }
        return nextList;
      });
    });

    eventSource.addEventListener('alert', (event) => {
      const alertEvt = JSON.parse(
        (event as MessageEvent).data
      ) as MarketAlertEvent;
      setAlerts((prev) => {
        if (prev.some((a) => a.id === alertEvt.id)) return prev;
        return [alertEvt, ...prev].slice(0, 40);
      });
      setLiveToastAlert(alertEvt);
    });

    eventSource.onerror = () => {
      setStreamConnected(false);
      const current = latestMarketStateRef.current;
      if (current.products.length > 0) {
        saveCurrentPriceSummaryToCache(
          current.products,
          current.rules,
          current.alerts,
          new Date().toISOString()
        );
      }
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setIsOnline(false);
        setUsingCachedSnapshot(true);
      }
    };

    return () => {
      eventSource.close();
    };
  }, [fetchMarketSnapshot, saveCurrentPriceSummaryToCache]);

  // Auto-dismiss live toast after 7 seconds
  useEffect(() => {
    if (!liveToastAlert) return;
    const t = setTimeout(() => setLiveToastAlert(null), 7000);
    return () => clearTimeout(t);
  }, [liveToastAlert]);

  // Freshness expiration alert check honoring user lead-days, frequency, and dry-pantry prefs
  useEffect(() => {
    if (products.length === 0 || marketList.length === 0) return;
    if (!freshnessPrefs.notifyApp && !freshnessPrefs.notifyEmail) return;

    const todayIso = getTodayIsoDate();
    const candidates = marketList.filter((item) => {
      if (!item.purchasedAt || item.consumed) {
        return false;
      }
      if (freshnessPrefs.oncePerProduct && item.freshnessAlertSent) {
        return false;
      }
      if (
        !freshnessPrefs.oncePerProduct &&
        item.freshnessAlertSentAt?.slice(0, 10) === todayIso
      ) {
        return false;
      }
      const product = products.find((p) => p.id === item.productId);
      if (!product) return false;
      const shelfInfo = parseShelfLifeInfo(
        product.characteristics.shelfLife,
        product.category,
        freshnessPrefs.daysBeforeExpiry
      );
      if (freshnessPrefs.skipLongShelfLife && shelfInfo.optimalDays > 90) {
        return false;
      }
      const elapsed = computeDaysBetween(item.purchasedAt, todayIso);
      return elapsed >= shelfInfo.warnAtDays;
    });

    if (candidates.length === 0) return;

    // Immediately lock freshnessAlertSent so each product fires strictly once (or once per day if repeat enabled)
    const candidateIds = new Set(candidates.map((c) => c.productId));
    const nowIso = new Date().toISOString();
    setMarketList((prev) => {
      const next = prev.map((item) =>
        candidateIds.has(item.productId)
          ? {
              ...item,
              freshnessAlertSent: true,
              freshnessAlertSentAt: nowIso,
            }
          : item
      );
      persistMarketList(next);
      return next;
    });

    // Dispatch alert per eligible product
    candidates.forEach(async (item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product || !item.purchasedAt) return;
      const shelfInfo = parseShelfLifeInfo(
        product.characteristics.shelfLife,
        product.category,
        freshnessPrefs.daysBeforeExpiry
      );
      const elapsed = computeDaysBetween(item.purchasedAt, todayIso);
      try {
        const res = await fetch('/api/alerts/freshness', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            productId: product.id,
            purchasedAt: item.purchasedAt,
            daysElapsed: elapsed,
            warnAtDays: shelfInfo.warnAtDays,
            emailRecipient: freshnessPrefs.notifyEmail
              ? freshnessPrefs.email
              : undefined,
          }),
        });
        if (res.ok) {
          const evt = (await res.json()) as MarketAlertEvent;
          setAlerts((prev) => {
            if (prev.some((a) => a.id === evt.id)) return prev;
            return [evt, ...prev].slice(0, 50);
          });
          if (freshnessPrefs.notifyApp) {
            setLiveToastAlert(evt);
          }
        }
      } catch {
        // Ignore transient network errors
      }
    });
  }, [
    marketList,
    products,
    freshnessPrefs,
    persistMarketList,
  ]);

  const handleCreateRule = async (input: {
    productId: string;
    channel: AlertChannel;
    condition: AlertCondition;
    threshold: number;
  }) => {
    const res = await fetch('/api/alerts/rules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error ?? 'Error al crear la regla');
    }
    const created = (await res.json()) as AlertRule;
    setRules((prev) => [created, ...prev]);
  };

  const handleToggleRule = async (ruleId: string) => {
    const res = await fetch(`/api/alerts/rules/${ruleId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    if (res.ok) {
      const updated = (await res.json()) as AlertRule;
      setRules((prev) => prev.map((r) => (r.id === ruleId ? updated : r)));
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    const res = await fetch(`/api/alerts/rules/${ruleId}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setRules((prev) => prev.filter((r) => r.id !== ruleId));
    }
  };

  const handleAckAlert = async (alertId: string) => {
    const res = await fetch(`/api/alerts/events/${alertId}/ack`, {
      method: 'PATCH',
    });
    if (res.ok) {
      setAlerts((prev) =>
        prev.map((a) => (a.id === alertId ? { ...a, acknowledged: true } : a))
      );
    }
  };

  const handleAckAllAlerts = async () => {
    const res = await fetch('/api/alerts/events/ack-all', { method: 'POST' });
    if (res.ok) {
      setAlerts((prev) => prev.map((a) => ({ ...a, acknowledged: true })));
    }
  };

  const handleSimulateEvent = async (productId?: string) => {
    const res = await fetch('/api/alerts/simulate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId }),
    });
    if (res.ok) {
      const evt = (await res.json()) as MarketAlertEvent;
      setAlerts((prev) => {
        if (prev.some((a) => a.id === evt.id)) return prev;
        return [evt, ...prev].slice(0, 40);
      });
      setLiveToastAlert(evt);
    }
  };

  const inspectedProduct = useMemo(
    () => products.find((p) => p.id === inspectedProductId) ?? null,
    [products, inspectedProductId]
  );

  const unacknowledgedAlerts = useMemo(
    () => alerts.filter((a) => !a.acknowledged).length,
    [alerts]
  );

  const selectedMarketListCount = useMemo(
    () => marketList.filter((i) => i.selected).length,
    [marketList]
  );

  const activeNavMeta =
    NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];
  const theme = SECTOR_THEME[sector];

  const renderNavIcon = (id: NavTab, sizeClass = 'w-4 h-4') => {
    if (id === 'dashboard') return <LayoutGrid className={`${sizeClass} shrink-0`} />;
    if (id === 'trends') return <TrendingUp className={`${sizeClass} shrink-0`} />;
    if (id === 'regions') return <MapPinned className={`${sizeClass} shrink-0`} />;
    if (id === 'seasons') return <Sprout className={`${sizeClass} shrink-0`} />;
    if (id === 'glossary') return <BookOpen className={`${sizeClass} shrink-0`} />;
    if (id === 'marketList') return <ShoppingBasket className={`${sizeClass} shrink-0`} />;
    return <Bell className={`${sizeClass} shrink-0`} />;
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900 overflow-x-clip">
      {/* Desktop Sidebar */}
      <aside className="hidden" aria-hidden="true">
        <div className="h-16 px-6 flex items-center justify-between relative">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              handleSelectModule('dashboard');
            }}
            className="ap-brand font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            AgroPulso
          </a>
          <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-xs font-semibold transition-colors ${theme.badgeClass}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${theme.dotClass}`} aria-hidden="true" />
            {theme.label}
          </span>
        </div>

        <div className="ap-wayuu" aria-hidden="true" />

        {/* Sector Selector in Desktop Sidebar */}
        <div className={`mx-3 mt-3 p-2.5 rounded-xl border transition-colors ${theme.cardClass}`}>
          <div className="flex items-center justify-between gap-2 px-0.5 text-xs font-medium text-slate-600 mb-2">
            <span>Información adaptada:</span>
          </div>
          <div
            className="grid grid-cols-1 gap-px bg-slate-200 border border-slate-200 rounded-md overflow-hidden"
            role="group"
            aria-label="Seleccionar sector"
          >
            {(['mayorista', 'tendero', 'consumidor'] as MarketSector[]).map(
              (sec) => {
                const secTheme = SECTOR_THEME[sec];
                const isSelected = sector === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => handleSectorChange(sec)}
                    className={`px-2.5 py-1.5 min-h-[32px] text-sm font-medium transition-colors whitespace-nowrap cursor-pointer inline-flex items-center justify-start gap-2 ${
                      isSelected
                        ? secTheme.activeButtonClass
                        : `bg-white ${secTheme.inactiveButtonClass}`
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        isSelected ? 'bg-white' : secTheme.dotClass
                      }`}
                      aria-hidden="true"
                    />
                    {secTheme.label}
                  </button>
                );
              }
            )}
          </div>
          <p className={`px-0.5 mt-2 text-xs font-medium leading-snug transition-colors ${theme.descClass}`}>
            {theme.shortDesc}
          </p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto" aria-label="Navegación principal">
          <div className="px-2 pb-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Módulos ({NAV_ITEMS.length})
          </div>
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectModule(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? item.sidebarActiveClass
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border-l-4 border-l-transparent'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-md inline-flex items-center justify-center shrink-0 transition-colors ${
                      isActive
                        ? item.iconTileClass
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {renderNavIcon(item.id, 'w-3.5 h-3.5')}
                  </span>
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 shrink-0">
                  {item.id === 'alerts' && unacknowledgedAlerts > 0 && (
                    <span
                      className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white font-mono text-xs leading-[18px] text-center font-semibold tabular-nums"
                    >
                      {unacknowledgedAlerts}
                    </span>
                  )}
                  {item.id === 'marketList' && selectedMarketListCount > 0 && (
                    <span
                      className="min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-600 text-white font-mono text-xs leading-[18px] text-center font-semibold tabular-nums"
                    >
                      {selectedMarketListCount}
                    </span>
                  )}
                  <span
                    className={`font-mono text-xs font-semibold px-1.5 py-0.5 rounded border tabular-nums ${
                      isActive
                        ? item.headerPillClass
                        : 'text-slate-400 bg-white border-slate-200'
                    }`}
                  >
                    {item.number}
                  </span>
                </span>
              </button>
            );
          })}
                  <div className="mt-4 pt-3 border-t border-slate-200 px-2 hidden lg:block">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Atajos</div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-xs text-slate-600">
              <dt><kbd className="kb">1</kbd>–<kbd className="kb">7</kbd></dt><dd>Cambiar de módulo</dd>
              <dt><kbd className="kb">/</kbd></dt><dd>Buscar producto</dd>
              <dt><kbd className="kb">N</kbd></dt><dd>Nueva alerta</dd>
            </dl>
          </div>
        </nav>

        {/* Google Auth + SSE Live Stream + La Vache Development Credit */}
        <div className="p-4 border-t border-slate-200 text-xs space-y-3">
          {authUser ? (
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center gap-2 min-w-0">
                {authUser.photoURL ? (
                  <img
                    src={authUser.photoURL}
                    alt={authUser.displayName || 'Usuario'}
                    className="w-7 h-7 rounded-full border border-slate-200 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-700 font-semibold flex items-center justify-center shrink-0">
                    {(authUser.displayName || authUser.email || 'U')[0].toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-slate-900 truncate">
                    {authUser.displayName || 'Cuenta Google'}
                  </div>
                  <div className="text-xs text-emerald-700 inline-flex items-center gap-1">
                    <Cloud className="w-3 h-3 shrink-0" />
                    Sincronizado
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleGoogleSignOut()}
                  disabled={authLoading}
                  title="Cerrar sesión"
                  className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors cursor-pointer shrink-0"
                  aria-label="Cerrar sesión de Google"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => void handleGoogleSignIn()}
                disabled={authLoading}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 min-h-[36px] text-xs font-medium text-slate-800 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg shadow-2xs transition-colors cursor-pointer disabled:opacity-60"
              >
                <GoogleBadgeIcon />
                {authLoading ? 'Conectando...' : 'Ingresar con Google'}
              </button>
              {authError && (
                <p className="text-xs text-rose-700 leading-tight">
                  {authError}
                </p>
              )}
            </div>
          )}

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  streamConnected ? 'bg-emerald-600 ap-live' : 'bg-amber-500'
                }`}
                aria-hidden="true"
              />
              <span className="font-medium text-slate-700">
                {sector === 'consumidor'
                  ? streamConnected
                    ? 'Precios del día activos'
                    : 'Actualizando precios...'
                  : streamConnected
                    ? `Precios oficiales SIPSA · semana ${SEMANA_SIPSA}`
                    : 'Reconectando flujo...'}
              </span>
            </div>
            {lastSyncTime && (
              <div className="font-mono text-xs text-slate-500 tabular-nums pl-4">
                {sector === 'consumidor' ? 'Actualizado: ' : 'Último pulso: '}
                {lastSyncTime}
              </div>
            )}
          </div>

          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
            <div className="space-y-1">
              <div className="text-xs font-medium text-slate-500">
                Desarrollo realizado por
              </div>
              <LaVacheLogo variant="compact" />
            </div>
            <button
              type="button"
              onClick={() => setShowIntro(true)}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/70 rounded-md transition-colors cursor-pointer shrink-0"
            >
              <Play className="w-3 h-3" />
              Intro
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar (Strict 1-row contract, module color accent) */}
        <header className="ap-masthead sticky top-0 z-30">
          <div className="ap-wayuu" aria-hidden="true" />
          <div className="h-14 lg:h-16 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-3 sm:gap-6 max-w-[1440px] w-full mx-auto">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                handleSelectModule('dashboard');
              }}
              className="ap-brand font-display text-lg sm:text-2xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            >
              <LogoFique size={30} />
              AgroPulso
            </a>

            <div className="hidden lg:flex items-center gap-3 min-w-0">
              <span className="ap-label !mb-0">Información para</span>
              <div className="ap-segmented" role="group" aria-label="Seleccionar sector">
                {(['mayorista', 'tendero', 'consumidor'] as MarketSector[]).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    aria-pressed={sector === sec}
                    onClick={() => handleSectorChange(sec)}
                    className={sector === sec ? 'is-on' : ''}
                  >
                    {SECTOR_THEME[sec].label}
                  </button>
                ))}
              </div>
              <span className="hidden xl:inline-flex items-center gap-1.5 text-xs text-slate-600 whitespace-nowrap">
                <span className={`w-2 h-2 rounded-full ${streamConnected ? 'bg-emerald-600 ap-live' : 'bg-amber-500'}`} aria-hidden="true" />
                {streamConnected ? `SIPSA-DANE · ${FECHA_DIARIO}` : 'Cargando…'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setShowIntro(true)}
              title="Desarrollo realizado por La Vache · Ver intro"
              className="inline-flex items-center gap-1.5 hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer shrink-0"
            >
              <span className="hidden md:inline text-xs text-slate-500">
                por
              </span>
              <span className="sm:hidden">
                <LaVacheLogo variant="mark" />
              </span>
              <span className="hidden sm:inline-flex">
                <LaVacheLogo variant="compact" />
              </span>
            </button>

            {authUser ? (
              <div className="lg:hidden inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-100 border border-slate-200">
                {authUser.photoURL ? (
                  <img
                    src={authUser.photoURL}
                    alt={authUser.displayName || 'Usuario'}
                    className="w-5 h-5 rounded-full"
                    referrerPolicy="no-referrer"
                  />
                ) : null}
                <button
                  type="button"
                  onClick={() => void handleGoogleSignOut()}
                  className="text-xs font-medium text-slate-700 hover:text-rose-700 cursor-pointer"
                  aria-label="Salir"
                >
                  Salir
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void handleGoogleSignIn()}
                disabled={authLoading}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 min-h-[38px] text-xs font-medium text-slate-800 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                <GoogleBadgeIcon />
                <span className="hidden sm:inline">Ingresar con Google</span>
                <span className="sm:hidden">Google</span>
              </button>
            )}

            <button
              type="button"
              data-shortcut="new-alert"
              onClick={() => {
                setAlertModalProduct(
                  products.find((p) => p.id === selectedProductId) ?? null
                );
                setAlertModalOpen(true);
              }}
              className={`inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 min-h-[38px] text-xs font-medium active:scale-[0.98] rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${theme.primaryBtnClass}`}
            >
              <BellPlus className="w-4 h-4 shrink-0" />
              <span className="sm:hidden">Alerta</span>
              <span className="hidden sm:inline">Nueva alerta</span>
              <kbd className="kb hidden lg:inline-flex !bg-transparent !text-white/80 !border-white/40">N</kbd>
            </button>
          </div>
          </div>

          <nav className="hidden lg:block border-t border-slate-900/10" aria-label="Navegación principal">
            <div className="ap-tabs px-8 max-w-[1440px] w-full mx-auto" role="tablist">
              {NAV_ITEMS.map((item) => {
                const isActive = activeTab === item.id;
                const badge =
                  item.id === 'alerts' ? unacknowledgedAlerts : item.id === 'marketList' ? selectedMarketListCount : 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    data-tab={item.id}
                    onClick={() => handleSelectModule(item.id)}
                    className={`ap-tab ${item.id === 'marketList' ? 'ap-tab-canasta' : ''} ${isActive ? 'is-on' : ''}`}
                    title={`${item.label} · tecla ${Number(item.number)}`}
                  >
                    <span className="ap-tab-num">{item.number}</span>
                    {item.id === 'marketList' ? (
                      <span className="ap-canasta-ico">{renderNavIcon(item.id, 'w-5 h-5')}</span>
                    ) : (
                      renderNavIcon(item.id, 'w-4 h-4')
                    )}
                    <span className="whitespace-nowrap">{item.id === 'marketList' ? 'Mi canasta' : item.mobileLabel}</span>
                    {badge > 0 && <span className="ap-tab-badge">{badge}</span>}
                  </button>
                );
              })}
              <span className="ap-tab-indicador" aria-hidden="true" />
              <span className="ml-auto hidden xl:inline-flex items-center gap-1.5 text-xs text-slate-500 whitespace-nowrap pl-4">
                <kbd className="kb">1</kbd>–<kbd className="kb">7</kbd> módulos
                <kbd className="kb ml-2">/</kbd> buscar
                <kbd className="kb ml-2">N</kbd> alerta
              </span>
            </div>
          </nav>
        </header>

        {/* Live Alert Toast Notification */}
        {liveToastAlert && (
          <div className="px-3.5 sm:px-6 lg:px-8 pt-3 sm:pt-4">
            <div className="bg-white border border-amber-300 rounded-xl p-3 sm:p-3.5 shadow-sm flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-start sm:items-center gap-2.5 min-w-0 text-xs flex-1">
                <Bell className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
                <div className="min-w-0">
                  <span className="font-semibold text-slate-900">
                    {liveToastAlert.title}
                  </span>
                  <span className="text-slate-500 mx-1.5">·</span>
                  <span className="text-slate-700">{liveToastAlert.message}</span>
                  {liveToastAlert.kind !== 'freshness' && (
                    <span className="font-mono font-semibold text-slate-900 ml-1.5 tabular-nums">
                      (
                      {sector === 'consumidor'
                        ? `${formatCurrency(pricePerPound(liveToastAlert.newPrice))}/lb`
                        : `${formatCurrency(liveToastAlert.newPrice)}/kg`}{' '}
                      · {formatPct(liveToastAlert.deltaPct)})
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-auto">
                <button
                  type="button"
                  onClick={() => {
                    handleSelectModule('alerts');
                    setLiveToastAlert(null);
                  }}
                  className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md cursor-pointer ${theme.softBtnClass}`}
                >
                  Ver alertas
                </button>
                <button
                  type="button"
                  onClick={() => setLiveToastAlert(null)}
                  className="p-2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Cerrar notificación"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-24 lg:pb-8 max-w-[1440px] w-full mx-auto">
          {/* Mobile / Tablet: selector de sector como franja editorial */}
          <div className="ap-sector-strip lg:hidden sticky top-[60px] z-20 -mx-3.5 sm:-mx-6 -mt-4 sm:-mt-6 px-3.5 sm:px-6 mb-4">
            <div className="flex items-center justify-between gap-3 pt-2.5">
              <span className="ap-label !mb-0 whitespace-nowrap">Información para</span>
              <span className="hidden sm:inline text-xs text-slate-600 truncate">{theme.shortDesc}</span>
            </div>
            <div className="ap-segmented w-full mt-2 mb-2.5" role="group" aria-label="Seleccionar sector">
              {(['mayorista', 'tendero', 'consumidor'] as MarketSector[]).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  aria-pressed={sector === sec}
                  onClick={() => handleSectorChange(sec)}
                  className={`flex-1 ${sector === sec ? 'is-on' : ''}`}
                >
                  {SECTOR_THEME[sec].label}
                </button>
              ))}
            </div>
          </div>

          {(usingCachedSnapshot || !isOnline) &&
            lastSeenPriceSummary &&
            !loadError && (
              <div
                role="status"
                className="mb-4 bg-amber-50/95 border border-amber-300 rounded-xl p-3.5 sm:p-4 space-y-2.5 shadow-2xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <WifiOff className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <div className="text-xs text-amber-950 min-w-0">
                      <div className="font-semibold">
                        Modo sin conexión · Mostrando precios guardados en caché
                      </div>
                      <p className="text-xs text-amber-900/90 mt-0.5">
                        Última captura:{' '}
                        <span className="font-mono font-medium">
                          {new Date(
                            lastSeenPriceSummary.cachedAt
                          ).toLocaleString('es-CO', {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })}
                        </span>{' '}
                        · {lastSeenPriceSummary.productCount} productos · Prom.{' '}
                        <span className="font-mono font-semibold tabular-nums">
                          {sector === 'consumidor'
                            ? `${formatCurrency(
                                pricePerPound(lastSeenPriceSummary.avgRetailKg)
                              )}/lb`
                            : `${formatCurrency(
                                lastSeenPriceSummary.avgWholesaleKg
                              )}/kg may.`}
                        </span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void fetchMarketSnapshot()}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium text-amber-950 bg-white hover:bg-amber-100 border border-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Reintentar conexión
                  </button>
                </div>

                {lastSeenPriceSummary.highlights.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1 border-t border-amber-200/80">
                    {lastSeenPriceSummary.highlights.map((item) => {
                      const val =
                        sector === 'consumidor'
                          ? pricePerPound(item.retailPrice)
                          : item.wholesalePrice;
                      const unit = sector === 'consumidor' ? '/lb' : '/kg';
                      return (
                        <div
                          key={item.id}
                          className="px-2.5 py-1.5 rounded-lg bg-white/90 border border-amber-200 text-xs whitespace-nowrap shrink-0"
                        >
                          <span className="font-medium text-slate-800">
                            {item.name}:{' '}
                          </span>
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            {formatCurrency(val)}
                            {unit}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

          {loading ? (
            <div className="space-y-4 sm:space-y-6">
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse"
                  />
                ))}
              </div>
              <div className="h-96 bg-white border border-slate-200 rounded-xl animate-pulse" />
            </div>
          ) : loadError ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 text-center max-w-xl mx-auto mt-8 space-y-4">
              <div className="w-10 h-10 rounded-full bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
                <WifiOff className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Error al conectar con el mercado
                </h2>
                <p className="text-xs text-slate-600 mt-1">{loadError}</p>
              </div>

              {lastSeenPriceSummary &&
                lastSeenPriceSummary.highlights.length > 0 && (
                  <div className="text-left bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-900">
                        Resumen del último precio visto en caché
                      </span>
                      <span className="font-mono text-xs text-slate-500">
                        {new Date(
                          lastSeenPriceSummary.cachedAt
                        ).toLocaleString('es-CO', {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {lastSeenPriceSummary.highlights.map((item) => (
                        <div
                          key={item.id}
                          className="p-2.5 bg-white border border-slate-200/80 rounded-lg flex items-center justify-between gap-2"
                        >
                          <span className="font-medium text-slate-800 truncate">
                            {item.name}
                          </span>
                          <span className="font-mono font-semibold text-slate-900 tabular-nums shrink-0">
                            {sector === 'consumidor'
                              ? `${formatCurrency(
                                  pricePerPound(item.retailPrice)
                                )}/lb`
                              : `${formatCurrency(item.wholesalePrice)}/kg`}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              <button
                type="button"
                onClick={() => void fetchMarketSnapshot()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reintentar conexión
              </button>
            </div>
          ) : (
            <div key={activeTab} className="animate-module-enter space-y-4 sm:space-y-6">
              <Portada
                number={activeNavMeta.number}
                title={activeNavMeta.label}
                description={PORTADA[activeTab].desc}
                sectorLabel={theme.label}
                meta={
                  activeTab === 'alerts'
                    ? `${unacknowledgedAlerts} alertas sin atender`
                    : activeTab === 'marketList'
                      ? `${selectedMarketListCount} productos en tu lista`
                      : pais === 'CL'
                        ? 'Chile · CLP · ODEPA'
                        : pais === 'CO+'
                          ? 'Catálogo completo SIPSA · COP'
                        : pais !== 'CO'
                          ? 'Fuente oficial en preparación'
                          : `${products.length} productos · COP por kilo`
                }
                imageUrl={`./assets/products/${PORTADA[activeTab].img}.svg`}
                imageAlt=""
              />

              <SelectorPais pais={pais} onPais={setPais} />
              {pais === 'CO' ? (
                <FuenteBanner
                  total={products.length}
                  verificados={products.filter((p) => p.verified).length}
                />
              ) : (
                <PaisView pais={pais} />
              )}

              {pais === 'CO' && activeTab === 'dashboard' && (
                <PriceDashboardView
                  sector={sector}
                  products={products}
                  selectedProductId={selectedProductId}
                  onSelectProduct={setSelectedProductId}
                  onInspectProduct={(p) => setInspectedProductId(p.id)}
                  onOpenAlertModal={(p) => {
                    setAlertModalProduct(p);
                    setAlertModalOpen(true);
                  }}
                  activeAlertsCount={unacknowledgedAlerts}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  recentMovements={recentMovements}
                  marketList={marketList}
                  onToggleListItem={handleToggleListItem}
                  onOpenMarketList={() => handleSelectModule('marketList')}
                />
              )}

              {pais === 'CO' && activeTab === 'trends' && (
                <HistoricalTrendsView
                  sector={sector}
                  products={products}
                  selectedProductId={selectedProductId}
                  onSelectProduct={setSelectedProductId}
                  onInspectProduct={(p) => setInspectedProductId(p.id)}
                  onOpenAlertModal={(p) => {
                    setAlertModalProduct(p);
                    setAlertModalOpen(true);
                  }}
                />
              )}

              {pais === 'CO' && activeTab === 'regions' && (
                <RegionalGapsView
                  sector={sector}
                  products={products}
                  selectedProductId={selectedProductId}
                  onSelectProduct={setSelectedProductId}
                  onInspectProduct={(p) => setInspectedProductId(p.id)}
                />
              )}

              {pais === 'CO' && activeTab === 'seasons' && (
                <SeasonalHarvestView
                  sector={sector}
                  products={products}
                  onInspectProduct={(p) => setInspectedProductId(p.id)}
                />
              )}

              {pais === 'CO' && activeTab === 'alerts' && (
                <RealtimeAlertsView
                  sector={sector}
                  products={products}
                  alerts={alerts}
                  rules={rules}
                  onCreateRule={handleCreateRule}
                  onToggleRule={handleToggleRule}
                  onDeleteRule={handleDeleteRule}
                  onAckAlert={handleAckAlert}
                  onAckAllAlerts={handleAckAllAlerts}
                  onSimulateEvent={handleSimulateEvent}
                />
              )}

              {pais === 'CO' && activeTab === 'glossary' && (
                <GlossaryView
                  sector={sector}
                  products={products}
                  onInspectProduct={(p) => setInspectedProductId(p.id)}
                />
              )}

              {pais === 'CO' && activeTab === 'marketList' && (
                <MarketListView
                  sector={sector}
                  products={products}
                  marketList={marketList}
                  plannedDate={plannedDate}
                  onPlannedDateChange={handlePlannedDateChange}
                  freshnessPrefs={freshnessPrefs}
                  onUpdateFreshnessPrefs={handleUpdateFreshnessPrefs}
                  onToggleListItem={handleToggleListItem}
                  onUpdateListItem={handleUpdateListItem}
                  onAddSeasonalBasket={handleAddSeasonalBasket}
                  onClearList={handleClearList}
                  onInspectProduct={(p) => setInspectedProductId(p.id)}
                  freshnessAlerts={alerts.filter((a) => a.kind === 'freshness')}
                  onOpenDashboard={() => handleSelectModule('dashboard')}
                />
              )}
            </div>
          )}

          {/* Quiet Editorial Footer with La Vache Logo & Attribution */}
          <footer className="mt-8 pt-4 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
              <span className="font-display font-semibold text-slate-800">
                AgroPulso
              </span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-2">
                <span>Desarrollo realizado por</span>
                <button
                  type="button"
                  onClick={() => setShowIntro(true)}
                  title="Ver intro de La Vache"
                  className="inline-flex items-center hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <LaVacheLogo variant="lockup" />
                </button>
              </span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className={theme.textClass}>{theme.footerScope}</span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <a href="mailto:jaco@lavache.org" className="ap-contacto">
                jaco@lavache.org
              </a>
              <button
                type="button"
                onClick={() => setShowIntro(true)}
                className="lg:hidden inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
              >
                <Play className="w-2.5 h-2.5" />
                Ver intro
              </button>
            </div>

            <div className="flex items-center gap-2 font-mono text-xs tabular-nums lg:hidden">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  streamConnected ? 'bg-emerald-600' : 'bg-amber-500'
                }`}
                aria-hidden="true"
              />
              <span>
                {streamConnected ? `SIPSA · ${FECHA_DIARIO}` : 'Cargando'}
                {lastSyncTime ? ` · ${lastSyncTime}` : ''}
              </span>
            </div>
          </footer>
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (Thumb-Zone Ergonomics) */}
      <nav
        aria-label="Navegación móvil"
        className="ap-bottomnav lg:hidden fixed bottom-0 inset-x-0 z-40 pb-safe"
      >
        <div className="flex items-stretch h-14 overflow-visible">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            if (item.id === 'marketList') {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectModule(item.id)}
                  aria-label={`Mi canasta${selectedMarketListCount ? `, ${selectedMarketListCount} productos` : ''}`}
                  className="relative flex-1 min-w-[64px] flex flex-col items-center justify-end pb-1 cursor-pointer"
                >
                  <span className={`ap-canasta-fab ${isActive ? 'is-on' : ''}`}>
                    {renderNavIcon(item.id, 'w-7 h-7')}
                    {selectedMarketListCount > 0 && (
                      <span className="ap-canasta-count">{selectedMarketListCount}</span>
                    )}
                  </span>
                  <span className={`text-xs leading-tight font-semibold ${isActive ? 'text-slate-900' : 'text-slate-600'}`}>
                    Canasta
                  </span>
                </button>
              );
            }
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectModule(item.id)}
                className={`relative flex-1 min-w-[48px] flex flex-col items-center justify-center gap-0.5 min-h-[44px] px-0.5 transition-colors cursor-pointer ${
                  isActive
                    ? item.mobileActiveTextClass
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <div className="relative">
                  {renderNavIcon(item.id, 'w-5 h-5')}
                  {item.id === 'alerts' && unacknowledgedAlerts > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white font-mono text-xs leading-4 text-center tabular-nums">
                      {unacknowledgedAlerts}
                    </span>
                  )}
                </div>
                <span className="text-[11px] leading-tight tracking-tight whitespace-nowrap truncate max-w-full">
                  {item.mobileLabel}
                </span>
                {isActive && (
                  <span className="absolute top-0 inset-x-2 h-[3px] bg-amber-400" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Product Characteristics & Harvest Detail Drawer */}
      <ProductDetailDrawer
        sector={sector}
        product={inspectedProduct}
        onClose={() => setInspectedProductId(null)}
        onCreateAlert={(p) => {
          setInspectedProductId(null);
          setAlertModalProduct(p);
          setAlertModalOpen(true);
        }}
        onOpenTrends={(p) => {
          setInspectedProductId(null);
          setSelectedProductId(p.id);
          handleSelectModule('trends');
        }}
        favoriteRecipes={favoriteRecipes}
        onToggleFavoriteRecipe={handleToggleFavoriteRecipe}
      />

      {/* Global Create Alert Modal */}
      <AlertRuleModal
        sector={sector}
        open={alertModalOpen}
        products={products}
        initialProduct={alertModalProduct}
        onClose={() => setAlertModalOpen(false)}
        onSubmit={handleCreateRule}
      />

      {/* La Vache Motion Systems Intro Overlay */}
      <LaVacheIntro open={showIntro} onFinish={() => setShowIntro(false)} />
    </div>
  );
}
