import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { marketEngine } from './server/marketData.ts';
import type { AlertChannel, AlertCondition, AlertRule } from './src/types/market.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());

  // Start real-time market tick engine
  marketEngine.start();

  // API: Initial market snapshot
  app.get('/api/market', (_req, res) => {
    res.json({
      products: marketEngine.products,
      rules: marketEngine.rules,
      alerts: marketEngine.alerts,
      serverTime: new Date().toISOString(),
    });
  });

  // API: Real-time SSE price & alert stream
  app.get('/api/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendEvent = (eventType: string, data: unknown) => {
      res.write(`event: ${eventType}\n`);
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    sendEvent('connected', { serverTime: new Date().toISOString() });

    const unsubscribe = marketEngine.subscribe((eventType, data) => {
      sendEvent(eventType, data);
    });

    const keepAlive = setInterval(() => {
      res.write(': ping\n\n');
    }, 20000);

    req.on('close', () => {
      clearInterval(keepAlive);
      unsubscribe();
      res.end();
    });
  });

  // API: Create alert rule
  app.post('/api/alerts/rules', (req, res) => {
    const { productId, channel, condition, threshold } = req.body as {
      productId?: string;
      channel?: AlertChannel;
      condition?: AlertCondition;
      threshold?: number;
    };

    const product = marketEngine.products.find((p) => p.id === productId);
    if (!product) {
      res.status(400).json({ error: 'Producto no encontrado.' });
      return;
    }

    if (channel !== 'mayorista' && channel !== 'consumidor') {
      res.status(400).json({ error: 'Canal de alerta inválido.' });
      return;
    }

    if (
      condition !== 'above' &&
      condition !== 'below' &&
      condition !== 'pct_change'
    ) {
      res.status(400).json({ error: 'Condición de alerta inválida.' });
      return;
    }

    const numericThreshold = Number(threshold);
    if (!Number.isFinite(numericThreshold) || numericThreshold <= 0) {
      res.status(400).json({ error: 'El umbral debe ser un número positivo.' });
      return;
    }

    const newRule: AlertRule = {
      id: `rule-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      productId: product.id,
      productName: product.name,
      channel,
      condition,
      threshold: numericThreshold,
      active: true,
      createdAt: new Date().toISOString(),
    };

    marketEngine.rules = [newRule, ...marketEngine.rules];
    res.status(201).json(newRule);
  });

  // API: Toggle alert rule active state
  app.patch('/api/alerts/rules/:id', (req, res) => {
    const rule = marketEngine.rules.find((r) => r.id === req.params.id);
    if (!rule) {
      res.status(404).json({ error: 'Regla no encontrada.' });
      return;
    }
    if (typeof req.body?.active === 'boolean') {
      rule.active = req.body.active;
    } else {
      rule.active = !rule.active;
    }
    res.json(rule);
  });

  // API: Delete alert rule
  app.delete('/api/alerts/rules/:id', (req, res) => {
    const prevLen = marketEngine.rules.length;
    marketEngine.rules = marketEngine.rules.filter(
      (r) => r.id !== req.params.id
    );
    if (marketEngine.rules.length === prevLen) {
      res.status(404).json({ error: 'Regla no encontrada.' });
      return;
    }
    res.status(204).end();
  });

  // API: Acknowledge single alert event
  app.patch('/api/alerts/events/:id/ack', (req, res) => {
    const evt = marketEngine.alerts.find((a) => a.id === req.params.id);
    if (!evt) {
      res.status(404).json({ error: 'Alerta no encontrada.' });
      return;
    }
    evt.acknowledged = true;
    res.json(evt);
  });

  // API: Acknowledge all alerts
  app.post('/api/alerts/events/ack-all', (_req, res) => {
    for (const evt of marketEngine.alerts) {
      evt.acknowledged = true;
    }
    res.json({ ok: true });
  });

  // API: Trigger immediate live market fluctuation event
  app.post('/api/alerts/simulate', (req, res) => {
    const productId =
      typeof req.body?.productId === 'string' ? req.body.productId : undefined;
    const evt = marketEngine.simulateMarketEvent(productId);
    res.status(201).json(evt);
  });

  // API: Record one-time per-product freshness alert (app and/or email reference)
  app.post('/api/alerts/freshness', (req, res) => {
    const {
      productId,
      purchasedAt,
      daysElapsed,
      warnAtDays,
      emailRecipient,
    } = req.body as {
      productId?: string;
      purchasedAt?: string;
      daysElapsed?: number;
      warnAtDays?: number;
      emailRecipient?: string;
    };

    const product = marketEngine.products.find((p) => p.id === productId);
    if (!product) {
      res.status(400).json({ error: 'Producto no encontrado.' });
      return;
    }

    const dedupeKey = `freshness-${product.id}-${purchasedAt ?? 'na'}`;
    const existing = marketEngine.alerts.find((a) => a.ruleId === dedupeKey);
    if (existing) {
      res.status(200).json(existing);
      return;
    }

    const cleanEmail =
      typeof emailRecipient === 'string' && emailRecipient.includes('@')
        ? emailRecipient.trim()
        : undefined;

    const daysLabel = Number.isFinite(daysElapsed) ? Number(daysElapsed) : 0;
    const thresholdLabel = Number.isFinite(warnAtDays) ? Number(warnAtDays) : 3;

    const evt = {
      id: `evt-fresh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ruleId: dedupeKey,
      productId: product.id,
      productName: product.name,
      channel: 'consumidor' as const,
      severity: 'warning' as const,
      kind: 'freshness' as const,
      ...(cleanEmail ? { emailRecipient: cleanEmail } : {}),
      title: `Consumo prioritario: ${product.name}`,
      message: `Comprado hace ${daysLabel} días (referencia óptima desde el día ${thresholdLabel}). Si aún no lo has consumido, empieza a perder su frescura y características.`,
      oldPrice: product.retailPrice,
      newPrice: product.retailPrice,
      deltaPct: 0,
      timestamp: new Date().toISOString(),
      acknowledged: false,
    };

    marketEngine.alerts = [evt, ...marketEngine.alerts].slice(0, 50);
    res.status(201).json(evt);
  });

  // Vite middleware for dev, static dist for production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AgroPulso server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
