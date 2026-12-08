import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import catalogRoutes from './routes/catalog.js';
import authRoutes from './routes/auth.js';
import orderRoutes from './routes/orders.js';
import adminRoutes from './routes/admin.js';
import marketRoutes from './routes/market.js';
import adminMarketRoutes from './routes/adminMarket.js';
import merchantRoutes from './routes/merchants.js';
import adminMerchantRoutes from './routes/adminMerchants.js';
import { UPLOAD_DIR } from './lib/upload.js';
import { query } from './db.js';
import { ensureDefaultSettings } from './lib/settings.js';
import { ensureAdmin } from './create-admin.js';

// Where the database actually points, without leaking the password
function dbTarget() {
  const raw = process.env.DATABASE_URL || '';
  if (raw.includes('{{')) return `unresolved variable reference in DATABASE_URL (${raw.slice(0, 60)})`;
  try {
    const u = new URL(raw);
    return `${u.hostname}:${u.port || 5432}/${u.pathname.replace(/^\//, '')}`;
  } catch {
    return `invalid or missing DATABASE_URL (${raw.slice(0, 40) || 'empty'})`;
  }
}

const withTimeout = (promise, ms, label) =>
  Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms)),
  ]);

console.log(`[boot] port=${process.env.PORT || 5000} · db=${dbTarget()}`);

// Apply schema changes (idempotent) and default settings on every start.
// Bounded so a bad DATABASE_URL fails loudly instead of hanging the healthcheck.
try {
  await withTimeout(
    (async () => {
      await query(fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
      await ensureDefaultSettings();
      // Creates the admin on first boot when ADMIN_EMAIL/ADMIN_PASSWORD are set
      const admin = await ensureAdmin({
        email: process.env.ADMIN_EMAIL,
        password: process.env.ADMIN_PASSWORD,
      });
      if (admin.ok) console.log(`[boot] admin ${admin.created ? 'created' : 'ok'}: ${admin.email}`);
      else if (process.env.ADMIN_EMAIL || process.env.ADMIN_PASSWORD) console.warn(`[boot] admin skipped: ${admin.reason}`);
    })(),
    20000,
    'database init'
  );
  console.log('[boot] database ready');
} catch (err) {
  console.error(`[boot] database init failed: ${err.message}`);
  process.exit(1);
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '100kb' }));

// Express 4 doesn't catch rejected promises from async handlers
const wrap = (router) => {
  for (const layer of router.stack) {
    for (const s of layer.route?.stack || []) {
      const fn = s.handle;
      if (fn.constructor.name === 'AsyncFunction') s.handle = (req, res, next) => fn(req, res, next).catch(next);
    }
  }
  return router;
};

app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '30d' }));
app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api', wrap(catalogRoutes));
app.use('/api/auth', wrap(authRoutes));
app.use('/api/orders', wrap(orderRoutes));
app.use('/api/market', wrap(marketRoutes));
app.use('/api/admin/market', wrap(adminMarketRoutes));
app.use('/api/merchants', wrap(merchantRoutes));
app.use('/api/admin/merchants', wrap(adminMerchantRoutes));
app.use('/api/admin', wrap(adminRoutes));

// Serve the built React app in production
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((err, _req, res, _next) => {
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: 'حجم الصورة أكبر من 8MB' });
  console.error(err);
  res.status(500).json({ error: 'حدث خطأ في الخادم' });
});

const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`API running on http://localhost:${port}`));
