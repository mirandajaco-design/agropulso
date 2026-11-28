// Versión sin servidor: el motor de mercado corre en el navegador.
// Responde las mismas rutas /api/* que server.ts, para que App.tsx funcione sin cambios.
import { marketEngine } from '../../server/marketData.ts';
import type { AlertChannel, AlertCondition, AlertRule } from '../types/market.ts';

marketEngine.start();

const json = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

function readBody(init?: RequestInit): Record<string, unknown> {
  if (!init?.body || typeof init.body !== 'string') return {};
  try {
    return JSON.parse(init.body) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function handle(path: string, method: string, body: Record<string, unknown>): Response {
  const e = marketEngine;

  if (path === '/api/market' && method === 'GET') {
    return json(200, {
      products: e.products,
      rules: e.rules,
      alerts: e.alerts,
      serverTime: new Date().toISOString(),
    });
  }

  if (path === '/api/alerts/rules' && method === 'POST') {
    const product = e.products.find((p) => p.id === body.productId);
    if (!product) return json(400, { error: 'Producto no encontrado.' });
    const channel = body.channel as AlertChannel;
    if (channel !== 'mayorista' && channel !== 'consumidor')
      return json(400, { error: 'Canal de alerta inválido.' });
    const condition = body.condition as AlertCondition;
    if (condition !== 'above' && condition !== 'below' && condition !== 'pct_change')
      return json(400, { error: 'Condición de alerta inválida.' });
    const threshold = Number(body.threshold);
    if (!Number.isFinite(threshold) || threshold <= 0)
      return json(400, { error: 'El umbral debe ser un número positivo.' });
    const rule: AlertRule = {
      id: `rule-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      productId: product.id,
      productName: product.name,
      channel,
      condition,
      threshold,
      active: true,
      createdAt: new Date().toISOString(),
    };
    e.rules = [rule, ...e.rules];
    return json(201, rule);
  }

  let m = path.match(/^\/api\/alerts\/rules\/([^/]+)$/);
  if (m) {
    const id = decodeURIComponent(m[1]);
    if (method === 'PATCH') {
      const rule = e.rules.find((r) => r.id === id);
      if (!rule) return json(404, { error: 'Regla no encontrada.' });
      rule.active = typeof body.active === 'boolean' ? body.active : !rule.active;
      return json(200, rule);
    }
    if (method === 'DELETE') {
      const prev = e.rules.length;
      e.rules = e.rules.filter((r) => r.id !== id);
      return e.rules.length === prev ? json(404, { error: 'Regla no encontrada.' }) : json(204);
    }
  }

  m = path.match(/^\/api\/alerts\/events\/([^/]+)\/ack$/);
  if (m && method === 'PATCH') {
    const evt = e.alerts.find((a) => a.id === decodeURIComponent(m![1]));
    if (!evt) return json(404, { error: 'Alerta no encontrada.' });
    evt.acknowledged = true;
    return json(200, evt);
  }

  if (path === '/api/alerts/events/ack-all' && method === 'POST') {
    for (const evt of e.alerts) evt.acknowledged = true;
    return json(200, { ok: true });
  }

  if (path === '/api/alerts/simulate' && method === 'POST') {
    const productId = typeof body.productId === 'string' ? body.productId : undefined;
    return json(201, e.simulateMarketEvent(productId));
  }

  if (path === '/api/alerts/freshness' && method === 'POST') {
    const product = e.products.find((p) => p.id === body.productId);
    if (!product) return json(400, { error: 'Producto no encontrado.' });
    const dedupeKey = `freshness-${product.id}-${body.purchasedAt ?? 'na'}`;
    const existing = e.alerts.find((a) => a.ruleId === dedupeKey);
    if (existing) return json(200, existing);
    const email =
      typeof body.emailRecipient === 'string' && body.emailRecipient.includes('@')
        ? body.emailRecipient.trim()
        : undefined;
    const days = Number.isFinite(body.daysElapsed) ? Number(body.daysElapsed) : 0;
    const warn = Number.isFinite(body.warnAtDays) ? Number(body.warnAtDays) : 3;
    const evt = {
      id: `evt-fresh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ruleId: dedupeKey,
      productId: product.id,
      productName: product.name,
      channel: 'consumidor' as const,
      severity: 'warning' as const,
      kind: 'freshness' as const,
      ...(email ? { emailRecipient: email } : {}),
      title: `Consumo prioritario: ${product.name}`,
      message: `Comprado hace ${days} días (referencia óptima desde el día ${warn}). Si aún no lo has consumido, empieza a perder su frescura y características.`,
      oldPrice: product.retailPrice,
      newPrice: product.retailPrice,
      deltaPct: 0,
      timestamp: new Date().toISOString(),
      acknowledged: false,
    };
    e.alerts = [evt, ...e.alerts].slice(0, 50);
    return json(201, evt);
  }

  return json(404, { error: 'Ruta no encontrada.' });
}

const realFetch = window.fetch.bind(window);
window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
  const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, location.href);
  if (url.pathname.startsWith('/api/') || /\/api\//.test(String(input))) {
    const path = url.pathname.slice(url.pathname.indexOf('/api/'));
    const method = (init?.method || 'GET').toUpperCase();
    return Promise.resolve(handle(path, method, readBody(init)));
  }
  return realFetch(input, init);
};

// EventSource local: transmite los mismos eventos que /api/stream.
const RealEventSource = window.EventSource;
class LocalEventSource extends EventTarget {
  readyState = 1;
  url: string;
  withCredentials = false;
  onopen: ((ev: Event) => void) | null = null;
  onmessage: ((ev: MessageEvent) => void) | null = null;
  onerror: ((ev: Event) => void) | null = null;
  private unsubscribe: () => void;
  constructor(url: string) {
    super();
    this.url = url;
    this.unsubscribe = marketEngine.subscribe((type, data) => this.emit(type, data));
    setTimeout(() => {
      this.onopen?.(new Event('open'));
      this.emit('connected', { serverTime: new Date().toISOString() });
    }, 0);
  }
  private emit(type: string, data: unknown) {
    if (this.readyState === 2) return;
    this.dispatchEvent(new MessageEvent(type, { data: JSON.stringify(data) }));
  }
  close() {
    this.readyState = 2;
    this.unsubscribe();
  }
}
(window as unknown as { EventSource: unknown }).EventSource = function (url: string, opts?: EventSourceInit) {
  return String(url).includes('/api/stream') ? new LocalEventSource(url) : new RealEventSource(url, opts);
} as unknown as typeof EventSource;
