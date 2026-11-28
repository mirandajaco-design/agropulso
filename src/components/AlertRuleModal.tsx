import { useEffect, useState } from 'react';
import { BellPlus, X } from 'lucide-react';
import type {
  AgriculturalProduct,
  AlertChannel,
  AlertCondition,
  MarketSector,
} from '../types/market.ts';
import { formatCurrency, pricePerPound } from '../utils/formatters.ts';
import { SECTOR_THEME } from '../utils/sectorTheme.ts';

interface AlertRuleModalProps {
  open: boolean;
  sector?: MarketSector;
  products: AgriculturalProduct[];
  initialProduct: AgriculturalProduct | null;
  onClose: () => void;
  onSubmit: (input: {
    productId: string;
    channel: AlertChannel;
    condition: AlertCondition;
    threshold: number;
  }) => Promise<void>;
}

export function AlertRuleModal({
  open,
  sector = 'mayorista',
  products,
  initialProduct,
  onClose,
  onSubmit,
}: AlertRuleModalProps) {
  const isConsumer = sector === 'consumidor';
  const isTendero = sector === 'tendero';
  const theme = SECTOR_THEME[sector];

  const [productId, setProductId] = useState(
    initialProduct?.id ?? products[0]?.id ?? ''
  );
  const [channel, setChannel] = useState<AlertChannel>(
    isConsumer ? 'consumidor' : 'mayorista'
  );
  const [condition, setCondition] = useState<AlertCondition>('below');
  const [threshold, setThreshold] = useState('5500');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const defaultChannel: AlertChannel = isConsumer ? 'consumidor' : 'mayorista';
    const target = initialProduct ?? products[0];
    if (target) {
      setProductId(target.id);
      const base =
        defaultChannel === 'mayorista' ? target.wholesalePrice : target.retailPrice;
      setThreshold(String(Math.round((base * 0.95) / 50) * 50));
    }
    setChannel(defaultChannel);
    setCondition('below');
    setError(null);
  }, [open, initialProduct, products, isConsumer]);

  if (!open) return null;

  const selected = products.find((p) => p.id === productId) ?? products[0];
  const numericThreshold = Number(threshold);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const num = Number(threshold);
    if (!Number.isFinite(num) || num <= 0) {
      setError('Ingresa un umbral positivo válido.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({
        productId: selected.id,
        channel: isConsumer ? 'consumidor' : channel,
        condition: isConsumer && condition === 'pct_change' ? 'below' : condition,
        threshold: num,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Error al guardar la regla.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/40 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-white border-t sm:border border-slate-200 rounded-t-2xl sm:rounded-xl shadow-lg overflow-hidden pb-safe"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Nueva alerta de precio"
      >
        <div className="sm:hidden pt-2.5 flex justify-center">
          <span className="w-10 h-1 bg-slate-300 rounded-full" aria-hidden="true" />
        </div>
        <div className={`px-5 py-3.5 sm:py-4 border-b border-slate-200 flex items-center justify-between ${theme.sectionBorderClass}`}>
          <h3 className="text-sm font-semibold text-slate-900 inline-flex items-center gap-2">
            <BellPlus className={`w-4 h-4 ${theme.textClass}`} />
            {isConsumer
              ? 'Nuevo aviso de precio para el hogar'
              : 'Nueva alerta de precio en tiempo real'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4 text-xs">
          <div>
            <label className="block text-slate-600 mb-1">Producto</label>
            <select
              value={selected?.id ?? ''}
              onChange={(e) => {
                const p = products.find((item) => item.id === e.target.value);
                setProductId(e.target.value);
                if (p && condition !== 'pct_change') {
                  const effectiveChannel = isConsumer ? 'consumidor' : channel;
                  const base =
                    effectiveChannel === 'mayorista'
                      ? p.wholesalePrice
                      : p.retailPrice;
                  setThreshold(String(Math.round((base * 0.96) / 50) * 50));
                }
              }}
              className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {isConsumer
                    ? `${p.name} · ${formatCurrency(pricePerPound(p.retailPrice))}/lb (${formatCurrency(p.retailPrice)}/kg)`
                    : isTendero
                      ? `${p.name} · Surtido: ${formatCurrency(p.wholesalePrice)} / Público: ${formatCurrency(p.retailPrice)}`
                      : `${p.name} · May: ${formatCurrency(p.wholesalePrice)} / Cons: ${formatCurrency(p.retailPrice)}`}
                </option>
              ))}
            </select>
          </div>

          <div className={isConsumer ? '' : 'grid grid-cols-2 gap-3'}>
            {!isConsumer && (
              <div>
                <label className="block text-slate-600 mb-1">
                  {isTendero ? 'Referencia' : 'Canal'}
                </label>
                <select
                  value={channel}
                  onChange={(e) => {
                    const nextChannel = e.target.value as AlertChannel;
                    setChannel(nextChannel);
                    if (selected && condition !== 'pct_change') {
                      const base =
                        nextChannel === 'mayorista'
                          ? selected.wholesalePrice
                          : selected.retailPrice;
                      setThreshold(String(Math.round((base * 0.96) / 50) * 50));
                    }
                  }}
                  className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                >
                  <option value="mayorista">
                    {isTendero ? 'Compra en plaza' : 'Compra mayorista'}
                  </option>
                  <option value="consumidor">
                    {isTendero ? 'Venta al público' : 'Consumidor final'}
                  </option>
                </select>
              </div>
            )}

            <div>
              <label className="block text-slate-600 mb-1">Condición</label>
              <select
                value={condition}
                onChange={(e) => {
                  const next = e.target.value as AlertCondition;
                  setCondition(next);
                  if (next === 'pct_change') {
                    setThreshold('3.0');
                  } else if (selected) {
                    const effectiveChannel = isConsumer ? 'consumidor' : channel;
                    const base =
                      effectiveChannel === 'mayorista'
                        ? selected.wholesalePrice
                        : selected.retailPrice;
                    setThreshold(String(Math.round((base * 0.96) / 50) * 50));
                  }
                }}
                className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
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
                ? 'Umbral de cambio (%)'
                : 'Precio objetivo (COP / kg)'}
            </label>
            <input
              type="number"
              step={condition === 'pct_change' ? '0.1' : '50'}
              min={condition === 'pct_change' ? '0.1' : '100'}
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
            />
            {condition !== 'pct_change' &&
              Number.isFinite(numericThreshold) &&
              numericThreshold > 0 && (
                <p className={`mt-1 text-xs font-mono ${theme.textClass} tabular-nums`}>
                  Equivalente por libra (500 g):{' '}
                  {formatCurrency(pricePerPound(numericThreshold))}/lb
                </p>
              )}
          </div>

          {error && <p className="text-rose-700 font-medium">{error}</p>}

          <div className="pt-2 grid grid-cols-2 sm:flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 sm:border-0 rounded-lg cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`min-h-[44px] px-4 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer disabled:opacity-60 ${theme.primaryBtnClass}`}
            >
              {submitting ? 'Guardando...' : 'Guardar alerta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
