import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Check,
  Clock,
  Mail,
  RotateCcw,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import type {
  AgriculturalProduct,
  FreshnessNotificationPrefs,
  MarketSector,
} from '../types/market.ts';
import {
  DEFAULT_FRESHNESS_PREFS,
  parseShelfLifeInfo,
} from '../utils/freshness.ts';
import { SECTOR_THEME } from '../utils/sectorTheme.ts';

interface FreshnessSettingsScreenProps {
  sector: MarketSector;
  products: AgriculturalProduct[];
  prefs: FreshnessNotificationPrefs;
  onSavePrefs: (next: FreshnessNotificationPrefs) => void;
  onBack: () => void;
  backLabel?: string;
}

const LEAD_DAY_PRESETS = [1, 2, 3, 5, 7];

const SAMPLE_IDS = [
  'fresa-nacional',
  'pechuga-pollo',
  'tomate-chonto',
  'queso-campesino',
  'papa-pastusa',
  'arroz-blanco',
];

export function FreshnessSettingsScreen({
  sector,
  products,
  prefs,
  onSavePrefs,
  onBack,
  backLabel = 'Volver a Lista de Mercado',
}: FreshnessSettingsScreenProps) {
  const theme = SECTOR_THEME[sector];
  const [draft, setDraft] = useState<FreshnessNotificationPrefs>(prefs);
  const [savedNotice, setSavedNotice] = useState(false);

  const isCustomDays = draft.daysBeforeExpiry !== null;
  const customDaysValue = draft.daysBeforeExpiry ?? 2;

  const sampleProducts = useMemo(() => {
    const picked = SAMPLE_IDS.map((id) =>
      products.find((p) => p.id === id)
    ).filter((p): p is AgriculturalProduct => Boolean(p));
    if (picked.length > 0) return picked;
    return products.slice(0, 5);
  }, [products]);

  const handleSave = () => {
    onSavePrefs(draft);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2600);
  };

  const handleReset = () => {
    setDraft(DEFAULT_FRESHNESS_PREFS);
    onSavePrefs(DEFAULT_FRESHNESS_PREFS);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2600);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Top Settings Header */}
      <section
        className={`bg-white border border-slate-200 rounded-xl p-4 sm:p-5 ${theme.sectionBorderClass}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <button
              type="button"
              onClick={onBack}
              className={`inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer ${theme.textHoverClass}`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {backLabel}
            </button>
            <div className="flex items-center gap-2 pt-1">
              <Sliders className={`w-4 h-4 shrink-0 ${theme.textClass}`} />
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
                Configuración de alertas de frescura
              </h2>
            </div>
            <p className="text-xs text-slate-600 max-w-2xl">
              Personaliza con cuántos días de anticipación quieres recibir el aviso antes de que tus alimentos comprados alcancen su fecha de caducidad estimada, por qué canales avisarte y qué productos incluir.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto sm:shrink-0">
            <button
              type="button"
              onClick={handleReset}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restablecer
            </button>
            <button
              type="button"
              onClick={handleSave}
              className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[38px] text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${theme.primaryBtnClass}`}
            >
              <Check className="w-3.5 h-3.5" />
              {savedNotice ? 'Preferencias guardadas' : 'Guardar configuración'}
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left column: Timing + Channels + Frequency */}
        <div className="xl:col-span-7 min-w-0 space-y-5">
          {/* 1. Lead time before expiration */}
          <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Clock className={`w-4 h-4 ${theme.textClass}`} />
                Anticipación del aviso antes de la caducidad estimada
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Define si el sistema calcula el umbral automáticamente según la vida útil de cada alimento o si prefieres un número fijo de días antes del vencimiento.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({ ...prev, daysBeforeExpiry: null }))
                }
                className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                  !isCustomDays
                    ? `${theme.softCardClass} ring-1 ring-slate-900/10`
                    : 'bg-slate-50/70 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">
                    Automático proporcional
                  </span>
                  {!isCustomDays && (
                    <span className={`text-xs font-semibold ${theme.textClass}`}>
                      Activo
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Avisa cuando resta ~30% de vida fresca (ej. 1 día antes en berries y carnes, 2–4 días antes en hortalizas).
                </p>
              </button>

              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    daysBeforeExpiry: prev.daysBeforeExpiry ?? 2,
                  }))
                }
                className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                  isCustomDays
                    ? `${theme.softCardClass} ring-1 ring-slate-900/10`
                    : 'bg-slate-50/70 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">
                    Días exactos antes de vencer
                  </span>
                  {isCustomDays && (
                    <span className={`text-xs font-semibold ${theme.textClass}`}>
                      {customDaysValue}{' '}
                      {customDaysValue === 1 ? 'día antes' : 'días antes'}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Elige exactamente cuántos días antes de la caducidad estimada quieres recibir la alerta de consumo prioritario.
                </p>
              </button>
            </div>

            {isCustomDays && (
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label
                    htmlFor="freshness-days-before"
                    className="text-xs font-medium text-slate-800"
                  >
                    Días de anticipación antes de perder frescura:
                  </label>
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          daysBeforeExpiry: Math.max(
                            1,
                            (prev.daysBeforeExpiry ?? 2) - 1
                          ),
                        }))
                      }
                      className="w-8 h-8 rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer"
                      aria-label="Disminuir días"
                    >
                      -
                    </button>
                    <input
                      id="freshness-days-before"
                      type="number"
                      min={1}
                      max={60}
                      value={customDaysValue}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (Number.isFinite(val)) {
                          setDraft((prev) => ({
                            ...prev,
                            daysBeforeExpiry: Math.max(
                              1,
                              Math.min(60, Math.round(val))
                            ),
                          }));
                        }
                      }}
                      className="w-16 h-8 text-center font-mono text-xs font-semibold bg-white border border-slate-200 rounded-md text-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          daysBeforeExpiry: Math.min(
                            60,
                            (prev.daysBeforeExpiry ?? 2) + 1
                          ),
                        }))
                      }
                      className="w-8 h-8 rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer"
                      aria-label="Aumentar días"
                    >
                      +
                    </button>
                    <span className="text-xs text-slate-600 ml-1">días</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-slate-500 mr-1">
                    Atajos rápidos:
                  </span>
                  {LEAD_DAY_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          daysBeforeExpiry: preset,
                        }))
                      }
                      className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                        customDaysValue === preset
                          ? theme.activeButtonClass
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {preset} {preset === 1 ? 'día antes' : 'días antes'}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* 2. Notification Channels */}
          <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Bell className={`w-4 h-4 ${theme.textClass}`} />
                Canales de aviso y frecuencia
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Escoge cómo quieres recibir el recordatorio cuando un alimento comprado empiece a perder sus características óptimas.
              </p>
            </div>

            <div className="space-y-3">
              <label className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50/70 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.notifyApp}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      notifyApp: e.target.checked,
                    }))
                  }
                  className="mt-0.5 w-4 h-4 rounded accent-sky-700 cursor-pointer"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                    <Bell className="w-3.5 h-3.5 text-slate-600" />
                    Alerta dentro de la aplicación
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Muestra un aviso emergente en pantalla y registra el evento en la pestaña Alertas en Tiempo Real.
                  </p>
                </div>
              </label>

              <div className="p-3 rounded-lg border border-slate-200 space-y-2.5">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.notifyEmail}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        notifyEmail: e.target.checked,
                      }))
                    }
                    className="mt-0.5 w-4 h-4 rounded accent-sky-700 cursor-pointer"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-slate-600" />
                      Aviso por correo electrónico
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Prepara el resumen listo para enviar a tu correo con los alimentos próximos a vencer y una receta rápida sugerida.
                    </p>
                  </div>
                </label>

                {draft.notifyEmail && (
                  <div className="pl-0 sm:pl-7">
                    <input
                      type="email"
                      value={draft.email}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, email: e.target.value }))
                      }
                      placeholder="tucorreo@ejemplo.com"
                      aria-label="Correo electrónico para alertas de frescura"
                      className={`w-full sm:max-w-sm min-h-[36px] px-3 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 ${theme.ringFocusClass}`}
                    />
                  </div>
                )}
              </div>

              <label className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50/70 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.oncePerProduct}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      oncePerProduct: e.target.checked,
                    }))
                  }
                  className="mt-0.5 w-4 h-4 rounded accent-sky-700 cursor-pointer"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-slate-600" />
                    Aviso único por producto (recomendado)
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Emite la alerta una sola vez por cada producto comprado para evitar notificaciones repetidas.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50/70 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.skipLongShelfLife}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      skipLongShelfLife: e.target.checked,
                    }))
                  }
                  className="mt-0.5 w-4 h-4 rounded accent-sky-700 cursor-pointer"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900">
                    Omitir granos y secos de larga duración (&gt; 90 días)
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Evita alertas de frescura en alimentos de despensa seca como arroz, lentejas, fríjol, garbanzo o panela.
                  </p>
                </div>
              </label>
            </div>
          </section>
        </div>

        {/* Right column: Live Rule Simulation Table */}
        <section className="xl:col-span-5 min-w-0 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">
              Simulación con tus preferencias actuales
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Así se calculará el momento de aviso según la vida fresca estimada de cada alimento.
            </p>
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {sampleProducts.map((p) => {
              const info = parseShelfLifeInfo(
                p.characteristics.shelfLife,
                p.category,
                draft.daysBeforeExpiry
              );
              const isSkipped =
                draft.skipLongShelfLife && info.optimalDays > 90;

              return (
                <div
                  key={p.id}
                  className="px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 truncate">
                      {p.name}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      Vida estimada: ~{info.optimalDays} días ({p.category})
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    {isSkipped ? (
                      <span className="inline-block px-2 py-0.5 text-xs font-medium bg-slate-100 text-slate-600 rounded">
                        Omitido (&gt;90 d)
                      </span>
                    ) : (
                      <>
                        <div className={`font-mono font-semibold tabular-nums ${theme.textClass}`}>
                          Aviso al día {info.warnAtDays}
                        </div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums">
                          {info.daysBeforeExpiry}{' '}
                          {info.daysBeforeExpiry === 1
                            ? 'día antes'
                            : 'días antes'}{' '}
                          del vencimiento
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-600">
            En alimentos de vida muy corta (ej. 3–4 días), el sistema asegura al menos 1 día desde la compra para evitar falsas alarmas el mismo día del mercado.
          </div>
        </section>
      </div>
    </div>
  );
}
