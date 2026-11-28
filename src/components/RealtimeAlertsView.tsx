import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Check,
  CheckCheck,
  Plus,
  Trash2,
  Zap,
} from 'lucide-react';
import type {
  AgriculturalProduct,
  AlertChannel,
  AlertCondition,
  AlertRule,
  MarketAlertEvent,
  MarketSector,
} from '../types/market.ts';
import {
  formatCurrency,
  formatPct,
  formatTimeAgo,
  pricePerPound,
} from '../utils/formatters.ts';
import { SECTOR_THEME } from '../utils/sectorTheme.ts';
import {
  MinimizeWindowButton,
  useWindowMinimized,
} from './WindowControls.tsx';

interface RealtimeAlertsViewProps {
  sector?: MarketSector;
  products: AgriculturalProduct[];
  alerts: MarketAlertEvent[];
  rules: AlertRule[];
  onCreateRule: (input: {
    productId: string;
    channel: AlertChannel;
    condition: AlertCondition;
    threshold: number;
  }) => Promise<void>;
  onToggleRule: (ruleId: string) => Promise<void>;
  onDeleteRule: (ruleId: string) => Promise<void>;
  onAckAlert: (alertId: string) => Promise<void>;
  onAckAllAlerts: () => Promise<void>;
  onSimulateEvent: (productId?: string) => Promise<void>;
}

export function RealtimeAlertsView({
  sector = 'mayorista',
  products,
  alerts,
  rules,
  onCreateRule,
  onToggleRule,
  onDeleteRule,
  onAckAlert,
  onAckAllAlerts,
  onSimulateEvent,
}: RealtimeAlertsViewProps) {
  const isConsumer = sector === 'consumidor';
  const isTendero = sector === 'tendero';
  const theme = SECTOR_THEME[sector];

  const [productId, setProductId] = useState(products[0]?.id ?? '');
  const [channel, setChannel] = useState<AlertChannel>(
    isConsumer ? 'consumidor' : 'mayorista'
  );
  const [condition, setCondition] = useState<AlertCondition>('below');
  const [threshold, setThreshold] = useState('5500');
  const [submitting, setSubmitting] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [feedMin, toggleFeedMin] = useWindowMinimized('alerts_feed');
  const [builderMin, toggleBuilderMin] = useWindowMinimized('alerts_builder');
  const [rulesMin, toggleRulesMin] = useWindowMinimized('alerts_rules');

  const selectedProduct = products.find((p) => p.id === productId) ?? products[0];

  useEffect(() => {
    const nextChannel: AlertChannel = isConsumer ? 'consumidor' : 'mayorista';
    setChannel(nextChannel);
    if (isConsumer && condition === 'pct_change') {
      setCondition('below');
    }
    if (selectedProduct) {
      const base =
        nextChannel === 'mayorista'
          ? selectedProduct.wholesalePrice
          : selectedProduct.retailPrice;
      setThreshold(String(Math.round(base)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sector]);

  const visibleAlerts = useMemo(
    () =>
      isConsumer ? alerts.filter((a) => a.channel === 'consumidor') : alerts,
    [alerts, isConsumer]
  );

  const visibleRules = useMemo(
    () =>
      isConsumer ? rules.filter((r) => r.channel === 'consumidor') : rules,
    [rules, isConsumer]
  );

  const handleRuleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const num = Number(threshold);
    if (!Number.isFinite(num) || num <= 0) {
      setFormError('Ingresa un valor numérico positivo.');
      return;
    }
    setSubmitting(true);
    try {
      await onCreateRule({
        productId: selectedProduct.id,
        channel: isConsumer ? 'consumidor' : channel,
        condition: isConsumer && condition === 'pct_change' ? 'below' : condition,
        threshold: num,
      });
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'No se pudo crear la regla.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulate = async () => {
    setSimulating(true);
    try {
      await onSimulateEvent(selectedProduct?.id);
    } finally {
      setSimulating(false);
    }
  };

  const unacknowledgedCount = visibleAlerts.filter((a) => !a.acknowledged).length;
  const numericThreshold = Number(threshold);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Top Action Banner */}
      <section
        className={`bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4 ${theme.sectionBorderClass}`}
      >
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-slate-900">
              {isConsumer
                ? 'Alertas de precio para tu hogar'
                : isTendero
                  ? 'Alertas de surtido y precio al público'
                  : 'Alertas de cambios de precio en tiempo real'}
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-semibold rounded border ${theme.badgeClass}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${theme.dotClass}`} />
              {theme.label}
            </span>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            {isConsumer
              ? 'Recibe avisos cuando bajen o suban de precio los alimentos que compras para tu casa.'
              : isTendero
                ? 'Monitorea caídas de precio en plaza para surtir a mejor costo y ajustes en venta al público.'
                : 'Recibe notificaciones automáticas ante fluctuaciones mayoristas o minoristas y configura umbrales personalizados.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 shrink-0">
          {!isConsumer && (
            <button
              type="button"
              onClick={handleSimulate}
              disabled={simulating}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[40px] text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <Zap className="w-3.5 h-3.5 text-amber-600" />
              {simulating ? 'Generando pulso...' : 'Simular cambio en mercado'}
            </button>
          )}

          {unacknowledgedCount > 0 && (
            <button
              type="button"
              onClick={onAckAllAlerts}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[40px] text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Marcar todas leídas ({unacknowledgedCount})
            </button>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Live Alert Feed (7 cols) */}
        <section
          className={`xl:col-span-7 min-w-0 bg-white border border-slate-200 rounded-xl overflow-hidden ${theme.sectionBorderClass}`}
        >
          <div className={`px-5 py-3.5 ${feedMin ? '' : 'border-b border-slate-200'} flex items-center justify-between gap-2`}>
            <h3 className="text-sm font-semibold text-slate-900 inline-flex items-center gap-2">
              <Bell className={`w-4 h-4 ${theme.textClass}`} />
              {isConsumer ? 'Avisos recientes de precios' : 'Historial de eventos en tiempo real'}
            </h3>
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {visibleAlerts.length} eventos
              </span>
              <MinimizeWindowButton
                minimized={feedMin}
                onToggle={toggleFeedMin}
                title="Historial de eventos"
              />
            </div>
          </div>

          {!feedMin && (visibleAlerts.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              {isConsumer
                ? 'Aún no hay avisos recientes para comprador final. Crea una alerta a la derecha para recibir notificación cuando baje un alimento.'
                : 'No hay alertas registradas todavía. Crea una regla o simula un movimiento de mercado para ver el flujo en tiempo real.'}
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto">
              {visibleAlerts.map((evt) => {
                const isUp = evt.deltaPct > 0;
                const severityLabel =
                  evt.severity === 'critical'
                    ? 'Alerta crítica'
                    : evt.severity === 'warning'
                      ? 'Variación relevante'
                      : 'Aviso de mercado';
                const severityColor =
                  evt.severity === 'critical'
                    ? 'text-rose-700'
                    : evt.severity === 'warning'
                      ? 'text-amber-700'
                      : 'text-emerald-700';

                return (
                  <li
                    key={evt.id}
                    className={`p-4 transition-colors ${
                      evt.acknowledged ? 'bg-white' : 'bg-amber-50/35'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 sm:gap-4">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className={`font-semibold inline-flex items-center gap-1 ${severityColor}`}>
                            <AlertTriangle className="w-3.5 h-3.5" />
                            {severityLabel}
                          </span>
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-medium text-slate-700">
                            {isConsumer
                              ? 'Precio hogar'
                              : isTendero
                                ? evt.channel === 'mayorista'
                                  ? 'Compra plaza'
                                  : 'Venta público'
                                : `Canal ${evt.channel}`}
                          </span>
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-slate-500 font-mono text-xs">
                            {formatTimeAgo(evt.timestamp)}
                          </span>
                        </div>

                        <h4 className="text-sm font-semibold text-slate-900">
                          {evt.title}
                        </h4>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {evt.message}
                        </p>

                        <div className="pt-1 flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
                          {evt.kind === 'freshness' ? (
                            <span className="font-sans text-xs text-amber-800 font-medium">
                              Aviso único de frescura en despensa
                              {evt.emailRecipient
                                ? ` · Correo: ${evt.emailRecipient}`
                                : ''}
                            </span>
                          ) : (
                            <>
                              {isConsumer ? (
                                <span className="text-slate-500">
                                  {formatCurrency(pricePerPound(evt.oldPrice))}/lb →{' '}
                                  <span className="font-semibold text-slate-900">
                                    {formatCurrency(pricePerPound(evt.newPrice))}/lb
                                  </span>
                                  <span className="text-slate-400">
                                    {' '}
                                    ({formatCurrency(evt.newPrice)}/kg)
                                  </span>
                                </span>
                              ) : (
                                <span className="text-slate-500">
                                  {formatCurrency(evt.oldPrice)} →{' '}
                                  <span className="font-semibold text-slate-900">
                                    {formatCurrency(evt.newPrice)}/kg
                                  </span>
                                </span>
                              )}
                              <span
                                className={`inline-flex items-center gap-0.5 font-semibold ${
                                  isUp ? 'text-rose-700' : 'text-emerald-700'
                                }`}
                              >
                                {isUp ? (
                                  <ArrowUpRight className="w-3.5 h-3.5" />
                                ) : (
                                  <ArrowDownRight className="w-3.5 h-3.5" />
                                )}
                                {formatPct(evt.deltaPct)}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      {!evt.acknowledged && (
                        <button
                          type="button"
                          onClick={() => onAckAlert(evt.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] text-xs font-medium text-slate-700 border border-slate-200 bg-white hover:bg-slate-50 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          Leída
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ))}
        </section>

        {/* Right Column: Rule Builder + Active Rules (5 cols) */}
        <div className="xl:col-span-5 min-w-0 space-y-4 sm:space-y-5">
          {/* Create rule form */}
          <section
            className={`bg-white border border-slate-200 rounded-xl p-4 sm:p-5 ${theme.sectionBorderClass}`}
          >
            <div className={`flex items-center justify-between gap-2 ${builderMin ? '' : 'mb-3'}`}>
              <h3 className="text-sm font-semibold text-slate-900">
                {isConsumer
                  ? 'Crear alerta de precio para el hogar'
                  : 'Configurar nueva regla de alerta'}
              </h3>
              <MinimizeWindowButton
                minimized={builderMin}
                onToggle={toggleBuilderMin}
                title="Nueva regla de alerta"
              />
            </div>
            {!builderMin && (
            <form onSubmit={handleRuleSubmit} className="space-y-3.5 text-xs">
              <div className="min-w-0">
                <label className="block text-slate-600 mb-1">Producto</label>
                <select
                  value={selectedProduct?.id ?? ''}
                  onChange={(e) => {
                    const next = products.find((p) => p.id === e.target.value);
                    setProductId(e.target.value);
                    if (next && condition !== 'pct_change') {
                      const effectiveChannel = isConsumer ? 'consumidor' : channel;
                      const base =
                        effectiveChannel === 'mayorista'
                          ? next.wholesalePrice
                          : next.retailPrice;
                      setThreshold(String(Math.round(base)));
                    }
                  }}
                  className={`w-full min-w-0 max-w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 ${theme.ringFocusClass}`}
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {isConsumer
                        ? `${p.name} (${formatCurrency(pricePerPound(p.retailPrice))}/lb · ${formatCurrency(p.retailPrice)}/kg)`
                        : isTendero
                          ? `${p.name} (Surtido: ${formatCurrency(p.wholesalePrice)} · Público: ${formatCurrency(p.retailPrice)})`
                          : `${p.name} (May: ${formatCurrency(p.wholesalePrice)} · Cons: ${formatCurrency(p.retailPrice)})`}
                    </option>
                  ))}
                </select>
              </div>

              <div className={isConsumer ? '' : 'grid grid-cols-1 sm:grid-cols-2 gap-3'}>
                {!isConsumer && (
                  <div className="min-w-0">
                    <label className="block text-slate-600 mb-1">
                      {isTendero ? 'Referencia' : 'Canal de compra'}
                    </label>
                    <select
                      value={channel}
                      onChange={(e) => {
                        const nextCh = e.target.value as AlertChannel;
                        setChannel(nextCh);
                        if (selectedProduct && condition !== 'pct_change') {
                          const base =
                            nextCh === 'mayorista'
                              ? selectedProduct.wholesalePrice
                              : selectedProduct.retailPrice;
                          setThreshold(String(Math.round(base)));
                        }
                      }}
                      className={`w-full min-w-0 max-w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 ${theme.ringFocusClass}`}
                    >
                      <option value="mayorista">
                        {isTendero ? 'Compra en plaza' : 'Mayorista'}
                      </option>
                      <option value="consumidor">
                        {isTendero ? 'Venta al público' : 'Consumidor final'}
                      </option>
                    </select>
                  </div>
                )}

                <div className="min-w-0">
                  <label className="block text-slate-600 mb-1">Condición</label>
                  <select
                    value={condition}
                    onChange={(e) => {
                      const nextCond = e.target.value as AlertCondition;
                      setCondition(nextCond);
                      if (nextCond === 'pct_change') {
                        setThreshold('3.5');
                      } else if (selectedProduct) {
                        const effectiveChannel = isConsumer ? 'consumidor' : channel;
                        const base =
                          effectiveChannel === 'mayorista'
                            ? selectedProduct.wholesalePrice
                            : selectedProduct.retailPrice;
                        setThreshold(String(Math.round(base)));
                      }
                    }}
                    className={`w-full min-w-0 max-w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 ${theme.ringFocusClass}`}
                  >
                    <option value="below">Baja de ($/kg)</option>
                    <option value="above">Sube de ($/kg)</option>
                    {!isConsumer && (
                      <option value="pct_change">Variación diaria (±%)</option>
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-600 mb-1">
                  {condition === 'pct_change'
                    ? 'Porcentaje de variación (%)'
                    : 'Precio objetivo (COP / kg)'}
                </label>
                <input
                  type="number"
                  step={condition === 'pct_change' ? '0.1' : '50'}
                  min={condition === 'pct_change' ? '0.1' : '100'}
                  value={threshold}
                  onChange={(e) => setThreshold(e.target.value)}
                  className={`w-full min-h-[42px] px-3 py-2 font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900 ${theme.ringFocusClass}`}
                />
                {condition !== 'pct_change' &&
                  Number.isFinite(numericThreshold) &&
                  numericThreshold > 0 && (
                    <p className={`mt-1 text-xs font-mono tabular-nums ${theme.textClass}`}>
                      Equivalente por libra (500 g):{' '}
                      {formatCurrency(pricePerPound(numericThreshold))}/lb
                    </p>
                  )}
              </div>

              {formError && (
                <p className="text-xs text-rose-700 font-medium">{formError}</p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className={`w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-medium rounded-lg transition-colors cursor-pointer disabled:opacity-60 ${theme.primaryBtnClass}`}
              >
                <Plus className="w-4 h-4" />
                {submitting
                  ? 'Guardando...'
                  : isConsumer
                    ? 'Activar aviso de precio'
                    : 'Activar regla en tiempo real'}
              </button>
            </form>
            )}
          </section>

          {/* Active Rules list */}
          <section
            className={`bg-white border border-slate-200 rounded-xl overflow-hidden ${theme.sectionBorderClass}`}
          >
            <div className={`px-5 py-3.5 ${rulesMin ? '' : 'border-b border-slate-200'} flex items-center justify-between gap-2`}>
              <h3 className="text-sm font-semibold text-slate-900">
                {isConsumer ? 'Tus avisos activos' : 'Reglas configuradas'}
              </h3>
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {visibleRules.filter((r) => r.active).length} activas
                </span>
                <MinimizeWindowButton
                  minimized={rulesMin}
                  onToggle={toggleRulesMin}
                  title="Reglas configuradas"
                />
              </div>
            </div>

            {!rulesMin && (visibleRules.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                Sin reglas configuradas. Agrega una arriba para monitorear precios automáticamente.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 text-xs max-h-[380px] overflow-y-auto">
                {visibleRules.map((rule) => {
                  const lbValue = formatCurrency(pricePerPound(rule.threshold));
                  const condLabel =
                    rule.condition === 'below'
                      ? isConsumer
                        ? `baja de ${lbValue}/lb (${formatCurrency(rule.threshold)}/kg)`
                        : `baja de ${formatCurrency(rule.threshold)}/kg`
                      : rule.condition === 'above'
                        ? isConsumer
                          ? `supera ${lbValue}/lb (${formatCurrency(rule.threshold)}/kg)`
                          : `supera ${formatCurrency(rule.threshold)}/kg`
                        : `varía ±${rule.threshold}% en 24h`;

                  return (
                    <li
                      key={rule.id}
                      className="p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-slate-900 truncate">
                          {rule.productName}
                        </div>
                        <div className="text-slate-500 mt-0.5 truncate">
                          {isConsumer
                            ? 'Precio hogar'
                            : isTendero
                              ? rule.channel === 'mayorista'
                                ? 'Compra plaza'
                                : 'Venta público'
                              : `Canal ${rule.channel}`}{' '}
                          · Si {condLabel}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleRule(rule.id)}
                          className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                            rule.active
                              ? theme.softBtnClass
                              : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                          }`}
                        >
                          {rule.active ? 'Activa' : 'Pausada'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRule(rule.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-700 rounded transition-colors cursor-pointer"
                          aria-label="Eliminar regla"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ))}
          </section>
        </div>
      </div>
    </div>
  );
}
