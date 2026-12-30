import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { BlessingStore } from './db.mjs';
import {
  IpRateLimiter,
  getClientIp,
  validateBlessingInput,
  verifyAdminPassphrase,
} from './security.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

/** Lightweight zero-dep .env loader (never overrides already-set container env vars) */
function loadDotEnv() {
  const envPath = path.join(ROOT_DIR, '.env');
  if (!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function parseTrustProxy(val) {
  if (val === undefined || val === '') return 1;
  if (val === 'true') return true;
  if (val === 'false') return false;
  const n = Number(val);
  return Number.isNaN(n) ? val : n;
}

loadDotEnv();

const PORT = Number(process.env.PORT || 3001);
const DB_PATH = path.resolve(ROOT_DIR, process.env.DB_PATH || 'data/blessings.sqlite');
const ADMIN_PASSPHRASE = process.env.ADMIN_PASSPHRASE || '';
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const store = new BlessingStore(DB_PATH);
const limiter = new IpRateLimiter();

async function main() {
  await store.init();

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', parseTrustProxy(process.env.TRUST_PROXY));

  app.use(express.json({ limit: '8kb' }));

  // Minimal security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Healthcheck for Docker & reverse proxy probes
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      count: store.countAll(),
      uptimeSec: Math.round(process.uptime()),
    });
  });

  // List blessings (pinned first -> real friends -> seed blessings)
  app.get('/api/blessings', (_req, res) => {
    const items = store.list(200);
    res.json({ items });
  });

  // Create a new blessing (anonymous, IP rate-limited, sanitized & filtered)
  app.post('/api/blessings', (req, res) => {
    const clientIp = getClientIp(req);
    const rateCheck = limiter.consume(`post:${clientIp}`, [
      {
        windowMs: 20 * 1000,
        limit: 1,
        message: '发送太快啦，请稍等几秒再写下一条祝福。',
      },
      {
        windowMs: 60 * 60 * 1000,
        limit: 8,
        message: '一小时内最多提交 8 条祝福，感谢你的热情！',
      },
    ]);

    if (!rateCheck.allowed) {
      res.setHeader('Retry-After', String(rateCheck.retryAfterSec));
      return res.status(429).json({
        error: rateCheck.message,
        retryAfterSec: rateCheck.retryAfterSec,
      });
    }

    const validation = validateBlessingInput(req.body?.content, req.body?.author);
    if (!validation.ok) {
      return res.status(400).json({ error: validation.error });
    }

    const id = `u-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const created = store.create({
      id,
      content: validation.content,
      shortLabel: validation.shortLabel,
      author: validation.author,
      createdAt: new Date().toISOString(),
      clientIp,
    });

    return res.status(201).json({ item: created });
  });

  // Like / "同祝" a blessing
  app.post('/api/blessings/:id/like', (req, res) => {
    const clientIp = getClientIp(req);
    const rateCheck = limiter.consume(`like:${clientIp}`, [
      {
        windowMs: 60 * 1000,
        limit: 30,
        message: '点赞太频繁了，稍后再试。',
      },
    ]);

    if (!rateCheck.allowed) {
      res.setHeader('Retry-After', String(rateCheck.retryAfterSec));
      return res.status(429).json({ error: rateCheck.message });
    }

    const updated = store.like(req.params.id);
    if (!updated) {
      return res.status(404).json({ error: '未找到该条祝福。' });
    }
    return res.json({ item: updated });
  });

  // Admin passphrase auth middleware (with brute-force IP throttle)
  function requireAdmin(req, res, next) {
    if (!ADMIN_PASSPHRASE) {
      return res.status(503).json({
        error: '服务端尚未配置 ADMIN_PASSPHRASE 环境变量，管理功能未启用。',
      });
    }

    const clientIp = getClientIp(req);
    const token = req.get('X-Admin-Token') || '';
    if (!verifyAdminPassphrase(token, ADMIN_PASSPHRASE)) {
      const failCheck = limiter.consume(`admin-fail:${clientIp}`, [
        {
          windowMs: 15 * 60 * 1000,
          limit: 10,
          message: '口令错误次数过多，请 15 分钟后再试。',
        },
      ]);
      if (!failCheck.allowed) {
        res.setHeader('Retry-After', String(failCheck.retryAfterSec));
        return res.status(429).json({ error: failCheck.message });
      }
      return res.status(401).json({ error: '管理口令不正确。' });
    }

    next();
  }

  app.post('/api/admin/verify', requireAdmin, (_req, res) => {
    res.json({ ok: true });
  });

  app.patch('/api/admin/blessings/:id/pin', requireAdmin, (req, res) => {
    const pinned = Boolean(req.body?.pinned);
    const updated = store.setPinned(req.params.id, pinned);
    if (!updated) {
      return res.status(404).json({ error: '未找到该条祝福。' });
    }
    return res.json({ item: updated });
  });

  app.delete('/api/admin/blessings/:id', requireAdmin, (req, res) => {
    const removed = store.remove(req.params.id);
    if (!removed) {
      return res.status(404).json({ error: '未找到该条祝福。' });
    }
    return res.json({ ok: true, id: req.params.id });
  });

  // Unknown API route -> crisp 404 JSON
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  // Serve built Vite frontend in production
  if (fs.existsSync(DIST_DIR)) {
    app.use(
      '/assets',
      express.static(path.join(DIST_DIR, 'assets'), {
        maxAge: '30d',
        immutable: true,
      })
    );
    app.use(
      express.static(DIST_DIR, {
        index: false,
        maxAge: '1h',
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  // Fallback JSON error handler (e.g., malformed JSON body)
  app.use((err, _req, res, _next) => {
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({ error: '请求体 JSON 格式不正确。' });
    }
    console.error('[server error]', err);
    return res.status(500).json({ error: '服务器开小差了，请稍后再试。' });
  });

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`[hny-2027] server listening on http://0.0.0.0:${PORT}`);
    console.log(`[hny-2027] sqlite file: ${DB_PATH} (${store.countAll()} blessings)`);
    if (!ADMIN_PASSPHRASE) {
      console.warn('[hny-2027] ADMIN_PASSPHRASE is not set — hidden admin actions are disabled.');
    }
  });

  const shutdown = (signal) => {
    console.log(`[hny-2027] received ${signal}, shutting down cleanly...`);
    server.close(() => {
      store.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('[hny-2027] fatal startup error:', err);
  process.exit(1);
});
