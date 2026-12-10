import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import nodemailer from 'nodemailer';
import { createDefaultFunnel } from './src/defaultFunnel.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin2026';
const AUTH_SECRET = process.env.AUTH_SECRET || 'funnelpro_hmac_secret_2026';

function createAuthToken() {
  const payload = `admin:${Date.now()}`;
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

function verifyAuthToken(token) {
  if (!token || typeof token !== 'string') return false;
  const lastDot = token.lastIndexOf('.');
  if (lastDot === -1) return false;
  const payload = token.slice(0, lastDot);
  const sig = token.slice(lastDot + 1);
  const expected = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('hex');
  if (sig.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const cookies = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      cookies[k] = v;
    }
  }
  return cookies;
}

function isAdminAuthenticated(req) {
  const cookies = parseCookies(req);
  return verifyAuthToken(cookies.funnelpro_auth);
}

function requireAdmin(req, res, next) {
  if (isAdminAuthenticated(req)) {
    return next();
  }
  return res.status(401).json({ error: 'No autorizado. Inicia sesión primero.' });
}

const IS_VERCEL = Boolean(process.env.VERCEL);
const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY || '';
const HAS_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_KEY);

const SEED_FUNNELS_FILE = path.join(__dirname, 'data', 'funnels.json');
const DATA_DIR = IS_VERCEL ? path.join('/tmp', 'funnelpro-data') : path.join(__dirname, 'data');
const FUNNELS_FILE = path.join(DATA_DIR, 'funnels.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const SMTP_FILE = path.join(DATA_DIR, 'smtp.json');
const UNSUB_FILE = path.join(DATA_DIR, 'unsubscribed.json');
const REMARKETING_FILE = path.join(DATA_DIR, 'remarketing-contacts.json');
const AUTOPAY_FILE = path.join(DATA_DIR, 'autopay.json');
const PAYMENT_DEFAULTS_FILE = path.join(DATA_DIR, 'payment-defaults.json');

app.use(cors());
app.use(express.json({ limit: '10mb' }));

function getDefaultSeedFunnels() {
  if (fs.existsSync(SEED_FUNNELS_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(SEED_FUNNELS_FILE, 'utf-8'));
    } catch {
      // Fallback
    }
  }
  return [createDefaultFunnel()];
}

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(FUNNELS_FILE)) {
    fs.writeFileSync(FUNNELS_FILE, JSON.stringify(getDefaultSeedFunnels(), null, 2), 'utf-8');
  }
  if (!fs.existsSync(ORDERS_FILE)) {
    fs.writeFileSync(ORDERS_FILE, JSON.stringify([], null, 2), 'utf-8');
  }
  if (!fs.existsSync(UNSUB_FILE)) {
    fs.writeFileSync(UNSUB_FILE, JSON.stringify([], null, 2), 'utf-8');
  }
}

async function sbGet(key, fallbackValue) {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/funnelpro_store?key=eq.${encodeURIComponent(key)}&select=value`,
    {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
      },
    }
  );
  if (!res.ok) {
    throw new Error(`Supabase GET ${key} failed (${res.status})`);
  }
  const rows = await res.json();
  if (Array.isArray(rows) && rows.length > 0 && rows[0].value !== undefined) {
    return rows[0].value;
  }
  // Seed initial value if not present yet
  await sbSet(key, fallbackValue);
  return fallbackValue;
}

async function sbSet(key, value) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/funnelpro_store?on_conflict=key`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify({ key, value, updated_at: new Date().toISOString() }),
  });
  if (!res.ok) {
    throw new Error(`Supabase SET ${key} failed (${res.status})`);
  }
}

async function readFunnels() {
  if (HAS_SUPABASE) {
    return sbGet('funnels', getDefaultSeedFunnels());
  }
  ensureDataFile();
  return JSON.parse(fs.readFileSync(FUNNELS_FILE, 'utf-8'));
}

async function writeFunnels(funnels) {
  if (HAS_SUPABASE) {
    await sbSet('funnels', funnels);
    return;
  }
  ensureDataFile();
  fs.writeFileSync(FUNNELS_FILE, JSON.stringify(funnels, null, 2), 'utf-8');
}

async function readOrders() {
  if (HAS_SUPABASE) {
    return sbGet('orders', []);
  }
  ensureDataFile();
  return JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf-8'));
}

async function writeOrders(orders) {
  if (HAS_SUPABASE) {
    await sbSet('orders', orders);
    return;
  }
  ensureDataFile();
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2), 'utf-8');
}

async function readUnsubscribed() {
  if (HAS_SUPABASE) {
    return sbGet('unsubscribed', []);
  }
  ensureDataFile();
  return JSON.parse(fs.readFileSync(UNSUB_FILE, 'utf-8'));
}

async function writeUnsubscribed(list) {
  if (HAS_SUPABASE) {
    await sbSet('unsubscribed', list);
    return;
  }
  ensureDataFile();
  fs.writeFileSync(UNSUB_FILE, JSON.stringify(list, null, 2), 'utf-8');
}

async function readSmtp() {
  if (HAS_SUPABASE) {
    const val = await sbGet('smtp', {});
    return val && Object.keys(val).length > 0 ? val : null;
  }
  if (!fs.existsSync(SMTP_FILE)) return null;
  return JSON.parse(fs.readFileSync(SMTP_FILE, 'utf-8'));
}

async function writeSmtp(cfg) {
  if (HAS_SUPABASE) {
    await sbSet('smtp', cfg);
    return;
  }
  ensureDataFile();
  fs.writeFileSync(SMTP_FILE, JSON.stringify(cfg, null, 2), 'utf-8');
}

async function readRemarketingContacts() {
  if (HAS_SUPABASE) {
    const val = await sbGet('remarketing_contacts', []);
    return Array.isArray(val) ? val : [];
  }
  if (!fs.existsSync(REMARKETING_FILE)) return [];
  return JSON.parse(fs.readFileSync(REMARKETING_FILE, 'utf-8'));
}

async function writeRemarketingContacts(list) {
  if (HAS_SUPABASE) {
    await sbSet('remarketing_contacts', list);
    return;
  }
  ensureDataFile();
  fs.writeFileSync(REMARKETING_FILE, JSON.stringify(list, null, 2), 'utf-8');
}

async function upsertRemarketingContact({ email, funnelName = 'Producto', offerTitle = '', slug = '', status = 'abandono' }) {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean || !clean.includes('@')) return;
  try {
    const list = await readRemarketingContacts();
    const idx = list.findIndex((c) => c.email === clean);
    const nowIso = new Date().toISOString();
    if (idx === -1) {
      list.unshift({
        email: clean,
        lastProduct: funnelName || 'Producto',
        lastOffer: offerTitle || '',
        lastSlug: slug || '',
        lastDate: nowIso,
        status: status === 'comprador' ? 'comprador' : 'abandono',
        count: 1,
      });
    } else {
      const prev = list[idx];
      list[idx] = {
        ...prev,
        lastProduct: funnelName || prev.lastProduct || 'Producto',
        lastOffer: offerTitle || prev.lastOffer || '',
        lastSlug: slug || prev.lastSlug || '',
        lastDate: nowIso,
        status: prev.status === 'comprador' || status === 'comprador' ? 'comprador' : 'abandono',
        count: (prev.count || 1) + 1,
      };
    }
    await writeRemarketingContacts(list);
  } catch {
    // Non-blocking
  }
}

async function maybeSendAutoDeliveryEmail(order) {
  try {
    if (!order || !order.customerEmail || !order.deliveryUrl || order.deliveryEmailSent) return false;
    const cfg = await readSmtp();
    if (!cfg || !cfg.autoSendDeliveryEmail || !cfg.user || !cfg.pass) return false;

    const transporter = nodemailer.createTransport({
      host: cfg.host || 'smtp.gmail.com',
      port: Number(cfg.port) || 465,
      secure: Number(cfg.port) === 465,
      auth: { user: cfg.user, pass: cfg.pass },
    });

    const productLabel = order.offerTitle || order.funnelName || 'Tu Producto Digital';
    const safeUrl = String(order.deliveryUrl).trim();
    const htmlBody = `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff;">
        <h2 style="color: #065f46; margin: 0 0 10px;">🎉 ¡Pago verificado! Aquí tienes tu acceso</h2>
        <p style="font-size: 14px; color: #334155; line-height: 1.6;">
          Hola, confirmamos tu pago automático para <strong>${productLabel.replace(/</g, '&lt;')}</strong> (Pedido <strong>${order.orderCode || ''}</strong>).
        </p>
        <div style="margin: 24px 0; text-align: center;">
          <a href="${safeUrl}" style="display: inline-block; background: #16a34a; color: #ffffff; font-weight: bold; text-decoration: none; padding: 14px 28px; border-radius: 12px; font-size: 15px;">📥 DESCARGAR MI PRODUCTO AHORA →</a>
        </div>
        <p style="font-size: 12px; color: #64748b; word-break: break-all;">
          Si el botón no abre, copia y pega este enlace en tu navegador:<br/>${safeUrl.replace(/</g, '&lt;')}
        </p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 22px 0 12px;" />
        <p style="font-size: 11px; color: #94a3b8; text-align: center; margin: 0;">
          Gracias por tu compra • Entrega Digital Automática
        </p>
      </div>
    `;

    await transporter.sendMail({
      from: `"${cfg.fromName || 'Entrega Digital'}" <${cfg.user}>`,
      replyTo: cfg.user,
      to: order.customerEmail,
      subject: `✅ Tu acceso está listo: ${productLabel}`,
      text: `¡Pago verificado! Descarga tu producto (${productLabel}) aquí:\n${safeUrl}\n\nPedido: ${order.orderCode || ''}`,
      html: htmlBody,
    });
    return true;
  } catch {
    return false;
  }
}

async function readAutoPayConfig() {
  if (HAS_SUPABASE) {
    const val = await sbGet('autopay_config', {});
    return val && Object.keys(val).length > 0 ? val : {};
  }
  if (!fs.existsSync(AUTOPAY_FILE)) return {};
  return JSON.parse(fs.readFileSync(AUTOPAY_FILE, 'utf-8'));
}

async function writeAutoPayConfig(cfg) {
  if (HAS_SUPABASE) {
    await sbSet('autopay_config', cfg);
    return;
  }
  ensureDataFile();
  fs.writeFileSync(AUTOPAY_FILE, JSON.stringify(cfg, null, 2), 'utf-8');
}

async function readPaymentDefaults() {
  if (HAS_SUPABASE) {
    const val = await sbGet('payment_defaults', {});
    return val && Object.keys(val).length > 0 ? val : {};
  }
  if (!fs.existsSync(PAYMENT_DEFAULTS_FILE)) return {};
  return JSON.parse(fs.readFileSync(PAYMENT_DEFAULTS_FILE, 'utf-8'));
}

async function writePaymentDefaults(cfg) {
  if (HAS_SUPABASE) {
    await sbSet('payment_defaults', cfg);
    return;
  }
  ensureDataFile();
  fs.writeFileSync(PAYMENT_DEFAULTS_FILE, JSON.stringify(cfg, null, 2), 'utf-8');
}

const VERIFICADOR_BASE_URL = (process.env.VERIFICADOR_BASE_URL || 'https://verificador-de-pago.vercel.app').replace(/\/+$/, '');

// Binance-style HMAC-SHA256 signed request to verificador-de-pago.vercel.app (Server-side only)
async function callVerificadorApi(method, pathStr, bodyObj = null, preloadedCfg = null) {
  const cfg = preloadedCfg || (await readAutoPayConfig());
  if (!cfg.apiKey || !cfg.apiSecret) {
    return { skipped: true, reason: 'missing_credentials' };
  }
  const upperMethod = method.toUpperCase();
  const bodyStr = bodyObj ? JSON.stringify(bodyObj) : '';
  const timestamp = String(Date.now());
  const payloadToSign = `${timestamp}${upperMethod}${pathStr}${bodyStr}`;
  const signature = crypto.createHmac('sha256', cfg.apiSecret).update(payloadToSign).digest('hex');

  const headers = {
    'X-API-KEY': cfg.apiKey,
    'X-TIMESTAMP': timestamp,
    'X-SIGNATURE': signature,
  };
  if (bodyStr) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${VERIFICADOR_BASE_URL}${pathStr}`, {
    method: upperMethod,
    headers,
    body: bodyStr || undefined,
  });
  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }
  return { ok: res.ok, status: res.status, data };
}

function sanitizeSlug(slug) {
  return String(slug || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

// Auth endpoints (password-only admin login)
app.get('/api/keepalive', async (req, res) => {
  try {
    if (HAS_SUPABASE) {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/funnelpro_store?select=key&limit=1`, {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
        },
      });
      return res.json({
        ok: r.ok,
        supabase: true,
        status: r.status,
        timestamp: new Date().toISOString(),
      });
    }
    await readFunnels();
    res.json({ ok: true, supabase: false, timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get('/api/auth/status', (req, res) => {
  res.json({ authenticated: isAdminAuthenticated(req) });
});

app.post('/api/auth/login', (req, res) => {
  const { password } = req.body || {};
  if (String(password || '') === ADMIN_PASSWORD) {
    const token = createAuthToken();
    res.setHeader(
      'Set-Cookie',
      `funnelpro_auth=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 7}`
    );
    return res.json({ ok: true });
  }
  return res.status(401).json({ error: 'Contraseña incorrecta' });
});

app.post('/api/auth/logout', (req, res) => {
  res.setHeader('Set-Cookie', 'funnelpro_auth=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
  res.json({ ok: true });
});

// List all funnels (admin)
app.get('/api/funnels', requireAdmin, async (req, res) => {
  try {
    const funnels = await readFunnels();
    res.json(funnels);
  } catch (err) {
    res.status(500).json({ error: 'Error al leer embudos', details: err.message });
  }
});

// Get funnel by slug (for public /f/:slug URL)
app.get('/api/funnels/slug/:slug', async (req, res) => {
  try {
    const funnels = await readFunnels();
    const funnel = funnels.find((f) => f.slug === req.params.slug);
    if (!funnel) {
      return res.status(404).json({ error: 'Embudo no encontrado' });
    }
    res.json(funnel);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener embudo', details: err.message });
  }
});

// Get funnel by id (admin)
app.get('/api/funnels/:id', requireAdmin, async (req, res) => {
  try {
    const funnels = await readFunnels();
    const funnel = funnels.find((f) => f.id === req.params.id);
    if (!funnel) {
      return res.status(404).json({ error: 'Embudo no encontrado' });
    }
    res.json(funnel);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener embudo', details: err.message });
  }
});

// Create new funnel (admin, auto-applies saved Yape / AutoPay QR defaults)
app.post('/api/funnels', requireAdmin, async (req, res) => {
  try {
    const [funnels, defaults] = await Promise.all([readFunnels(), readPaymentDefaults()]);
    const payload = req.body || {};
    let baseSlug = sanitizeSlug(payload.slug || payload.name || 'nuevo-embudo') || 'embudo';
    let slug = baseSlug;
    let counter = 1;
    while (funnels.some((f) => f.slug === slug)) {
      slug = `${baseSlug}-${counter++}`;
    }

    const baseFunnel = createDefaultFunnel({
      ...payload,
      id: `fnl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      slug,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      stats: { views: 0, buyClicks: 0, proofClicks: 0 },
    });

    if (defaults && Object.keys(defaults).length > 0) {
      baseFunnel.payment = {
        ...baseFunnel.payment,
        yapeQrUrl: defaults.yapeQrUrl || baseFunnel.payment.yapeQrUrl,
        yapeNumber: defaults.yapeNumber || baseFunnel.payment.yapeNumber,
        yapeName: defaults.yapeName || baseFunnel.payment.yapeName,
        autoQrUrl: defaults.autoQrUrl || '',
        autoNumber: defaults.autoNumber || '',
        autoName: defaults.autoName || '',
        autoShowNumber: Boolean(defaults.autoShowNumber),
      };
    }

    const newFunnel = baseFunnel;

    funnels.unshift(newFunnel);
    await writeFunnels(funnels);
    res.status(201).json(newFunnel);
  } catch (err) {
    res.status(500).json({ error: 'Error al crear embudo', details: err.message });
  }
});

// Update funnel (admin)
app.put('/api/funnels/:id', requireAdmin, async (req, res) => {
  try {
    const funnels = await readFunnels();
    const idx = funnels.findIndex((f) => f.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Embudo no encontrado' });
    }

    const payload = req.body || {};
    let slug = sanitizeSlug(payload.slug || funnels[idx].slug);
    if (!slug) {
      return res.status(400).json({ error: 'La URL personalizada (slug) no puede estar vacía' });
    }
    if (funnels.some((f, i) => i !== idx && f.slug === slug)) {
      return res.status(409).json({ error: `La URL "/f/${slug}" ya está en uso por otro embudo` });
    }

    const updated = {
      ...funnels[idx],
      ...payload,
      id: funnels[idx].id,
      slug,
      stats: funnels[idx].stats || { views: 0, buyClicks: 0, proofClicks: 0 },
      updatedAt: new Date().toISOString(),
    };

    funnels[idx] = updated;
    await writeFunnels(funnels);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Error al actualizar embudo', details: err.message });
  }
});

// Delete funnel (admin)
app.delete('/api/funnels/:id', requireAdmin, async (req, res) => {
  try {
    const funnels = await readFunnels();
    const filtered = funnels.filter((f) => f.id !== req.params.id);
    if (filtered.length === funnels.length) {
      return res.status(404).json({ error: 'Embudo no encontrado' });
    }
    await writeFunnels(filtered);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Error al eliminar embudo', details: err.message });
  }
});

// Track funnel conversion events
app.post('/api/funnels/:id/track', async (req, res) => {
  try {
    const { event } = req.body || {};
    const funnels = await readFunnels();
    const idx = funnels.findIndex((f) => f.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Embudo no encontrado' });
    }
    const stats = funnels[idx].stats || { views: 0, buyClicks: 0, proofClicks: 0 };
    if (event === 'view') stats.views += 1;
    if (event === 'buy_click') stats.buyClicks += 1;
    if (event === 'proof_click') stats.proofClicks += 1;
    funnels[idx].stats = stats;
    await writeFunnels(funnels);
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: 'Error al registrar evento', details: err.message });
  }
});

// Orders / Leads endpoints (POST is public from funnel checkout; GET/PATCH/DELETE are admin)
const AUTO_ORDER_GRACE_MS = 5 * 60 * 1000; // 5 min timer + 5 min grace = 10 min total before auto-delete

async function readAndPruneOrders() {
  const orders = await readOrders();
  const now = Date.now();
  const kept = orders.filter((o) => {
    if (o.status !== 'pendiente_auto') return true;
    const expiry = Number(o.expiresAt || 0) || (o.createdAt ? new Date(o.createdAt).getTime() + 5 * 60 * 1000 : 0);
    return expiry > 0 && now <= expiry + AUTO_ORDER_GRACE_MS;
  });
  if (kept.length !== orders.length) {
    await writeOrders(kept);
  }
  return kept;
}

app.get('/api/orders', requireAdmin, async (req, res) => {
  try {
    res.json(await readAndPruneOrders());
  } catch (err) {
    res.status(500).json({ error: 'Error al leer pedidos', details: err.message });
  }
});

app.post('/api/orders', async (req, res) => {
  try {
    const orders = await readOrders();
    const body = req.body || {};
    const newOrder = {
      id: `ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      funnelId: body.funnelId || '',
      funnelName: body.funnelName || '',
      slug: body.slug || '',
      customerEmail: String(body.customerEmail || body.customerContact || '').trim().toLowerCase(),
      emailConsent: body.emailConsent !== false,
      customerName: String(body.customerName || body.customerEmail || 'Cliente').trim(),
      customerContact: String(body.customerEmail || body.customerContact || '').trim(),
      offerTitle: String(body.offerTitle || '').trim(),
      amount: Number(body.amount || 0),
      currency: body.currency || 'S/',
      status: 'pendiente',
      createdAt: new Date().toISOString(),
    };
    orders.unshift(newOrder);
    await writeOrders(orders);
    if (newOrder.customerEmail && newOrder.emailConsent !== false) {
      await upsertRemarketingContact({
        email: newOrder.customerEmail,
        funnelName: newOrder.funnelName,
        offerTitle: newOrder.offerTitle,
        slug: newOrder.slug,
        status: 'comprador',
      });
    }
    res.status(201).json(newOrder);
  } catch (err) {
    res.status(500).json({ error: 'Error al guardar pedido', details: err.message });
  }
});

app.patch('/api/orders/:id', requireAdmin, async (req, res) => {
  try {
    const orders = await readOrders();
    const idx = orders.findIndex((o) => o.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Pedido no encontrado' });
    orders[idx] = { ...orders[idx], status: req.body?.status || orders[idx].status };
    await writeOrders(orders);
    res.json(orders[idx]);
  } catch (err) {
    res.status(500).json({ error: 'Error al actualizar pedido', details: err.message });
  }
});

app.delete('/api/orders/:id', requireAdmin, async (req, res) => {
  try {
    const orders = await readOrders();
    await writeOrders(orders.filter((o) => o.id !== req.params.id));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Error al eliminar pedido', details: err.message });
  }
});

// Hotmart Webhook (receives PURCHASE_APPROVED / PURCHASE_COMPLETE and saves lead + order)
app.post('/api/webhooks/hotmart', async (req, res) => {
  try {
    const expectedHottok = process.env.HOTMART_HOTTOK || '';
    if (expectedHottok) {
      const provided = req.headers['x-hotmart-hottok'] || req.body?.hottok || '';
      if (String(provided) !== expectedHottok) {
        return res.status(401).json({ error: 'Hottok inválido' });
      }
    }

    const body = req.body || {};
    const event = String(body.event || body.status || '').toUpperCase();
    const isApproved =
      !event ||
      event.includes('APPROVED') ||
      event.includes('COMPLETE') ||
      event.includes('PAID');

    if (!isApproved) {
      return res.json({ ok: true, ignored: event });
    }

    const buyer = body.data?.buyer || {};
    const product = body.data?.product || {};
    const purchase = body.data?.purchase || {};

    const customerEmail = String(buyer.email || body.email || '').trim().toLowerCase();
    const customerName = String(buyer.name || body.name || customerEmail || 'Cliente Hotmart').trim();
    const productName = String(product.name || body.prod_name || 'Producto Hotmart').trim();
    const amount = Number(purchase.price?.value ?? body.price ?? 0);
    const currency = String(purchase.price?.currency_value || body.currency || 'USD').trim();
    const txId = String(purchase.transaction || body.transaction || `hm_${Date.now()}`);

    const orders = await readOrders();
    if (!orders.some((o) => o.id === txId)) {
      orders.unshift({
        id: txId,
        funnelId: 'hotmart',
        funnelName: productName,
        slug: 'hotmart',
        customerEmail,
        emailConsent: true,
        customerName,
        customerContact: customerEmail,
        offerTitle: `Hotmart (${txId})`,
        amount,
        currency,
        status: 'pagado_hotmart',
        createdAt: new Date().toISOString(),
      });
      await writeOrders(orders);
    }

    res.json({ ok: true, recorded: true, transaction: txId });
  } catch (err) {
    res.status(500).json({ error: 'Error procesando webhook de Hotmart', details: err.message });
  }
});

// Payment Defaults (QR URL, Number, Name for Yape & AutoPay + showNumber switch)
app.get('/api/payment-defaults', requireAdmin, async (req, res) => {
  try {
    const defaults = await readPaymentDefaults();
    res.json({
      yapeQrUrl: defaults.yapeQrUrl || '',
      yapeNumber: defaults.yapeNumber || '',
      yapeName: defaults.yapeName || '',
      autoQrUrl: defaults.autoQrUrl || '',
      autoNumber: defaults.autoNumber || '',
      autoName: defaults.autoName || '',
      autoShowNumber: Boolean(defaults.autoShowNumber),
    });
  } catch (err) {
    res.status(500).json({ error: 'Error al leer QR predeterminados', details: err.message });
  }
});

app.post('/api/payment-defaults', requireAdmin, async (req, res) => {
  try {
    const b = req.body || {};
    const next = {
      yapeQrUrl: String(b.yapeQrUrl || '').trim(),
      yapeNumber: String(b.yapeNumber || '').trim(),
      yapeName: String(b.yapeName || '').trim(),
      autoQrUrl: String(b.autoQrUrl || '').trim(),
      autoNumber: String(b.autoNumber || '').trim(),
      autoName: String(b.autoName || '').trim(),
      autoShowNumber: Boolean(b.autoShowNumber),
      updatedAt: new Date().toISOString(),
    };
    await writePaymentDefaults(next);
    res.json({ ok: true, data: next });
  } catch (err) {
    res.status(500).json({ error: 'Error al guardar QR predeterminados', details: err.message });
  }
});

// AutoPay Config (API Key & API Secret for automatic Yape/Plin verification)
app.get('/api/autopay/config', requireAdmin, async (req, res) => {
  try {
    const cfg = await readAutoPayConfig();
    const secret = String(cfg.apiSecret || '');
    res.json({
      configured: Boolean(cfg.apiKey && secret),
      apiKey: cfg.apiKey || '',
      hasSecret: Boolean(secret),
      apiSecretMasked: secret ? `${secret.slice(0, 4)}••••••••${secret.slice(-2)}` : '',
      providerName: cfg.providerName || 'Verificación Automática Yape / Plin',
    });
  } catch (err) {
    res.status(500).json({ error: 'Error al leer configuración de verificación', details: err.message });
  }
});

app.post('/api/autopay/config', requireAdmin, async (req, res) => {
  try {
    const { apiKey = '', apiSecret = '', providerName = 'Verificación Automática Yape / Plin' } = req.body || {};
    const existing = await readAutoPayConfig();
    const next = {
      apiKey: String(apiKey).trim(),
      apiSecret: apiSecret ? String(apiSecret).trim() : existing.apiSecret || '',
      providerName: String(providerName).trim() || 'Verificación Automática Yape / Plin',
      updatedAt: new Date().toISOString(),
    };
    await writeAutoPayConfig(next);
    res.json({ ok: true, configured: Boolean(next.apiKey && next.apiSecret) });
  } catch (err) {
    res.status(500).json({ error: 'Error al guardar API Key / Secret', details: err.message });
  }
});

// AutoPay: Create unique order code + 0.01-0.20 random cents + 5-min timer + external verificador API
app.post('/api/autopay/create', async (req, res) => {
  try {
    const body = req.body || {};
    const funnelId = String(body.funnelId || '');
    const hasClientDetails = Boolean(body.productName && body.baseAmount !== undefined);

    // Run DB reads in parallel to cut latency dramatically (and prune expired auto-orders)
    const [orders, cfg, funnels] = await Promise.all([
      readAndPruneOrders(),
      readAutoPayConfig(),
      hasClientDetails ? Promise.resolve([]) : readFunnels(),
    ]);

    const funnel = funnels.find((f) => f.id === funnelId);
    const productName = String(body.productName || funnel?.hero?.headline || funnel?.name || 'Producto Digital').trim();
    const offerTitle = String(body.offerTitle || funnel?.name || productName).trim();
    const baseAmount = Number(body.baseAmount ?? funnel?.pricing?.offerPrice ?? 0);
    const currency = String(body.currency || funnel?.pricing?.currency || 'S/');
    const channel = body.channel === 'plin' ? 'plin' : 'yape';
    const customerEmail = String(body.customerEmail || '').trim().toLowerCase();
    const matchedOffer = (funnel?.pricing?.offers || []).find((o) => o.id === body.offerId || o.title === offerTitle);
    const deliveryUrl = String(body.autoDeliveryUrl || matchedOffer?.autoDeliveryUrl || funnel?.payment?.autoDeliveryUrl || '');

    const now = Date.now();
    // Collect active pending exact amounts within 5-minute window to avoid collisions
    const activeAmounts = new Set(
      orders
        .filter((o) => o.status === 'pendiente_auto' && Number(o.expiresAt || 0) > now)
        .map((o) => Number(o.amount).toFixed(2))
    );

    // Pick unique micro-commission from +0.01 to +0.20
    const candidates = [];
    for (let c = 1; c <= 20; c++) {
      candidates.push(c / 100);
    }
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    let chosenCents = candidates[0];
    for (const c of candidates) {
      if (!activeAmounts.has((baseAmount + c).toFixed(2))) {
        chosenCents = c;
        break;
      }
    }

    let exactAmount = Number((baseAmount + chosenCents).toFixed(2));
    let orderCode = `FP-${Math.floor(100000 + Math.random() * 900000)}`;
    let expiresAt = now + 5 * 60 * 1000;

    // Call external verificador-de-pago.vercel.app using preloaded config
    const ext = await callVerificadorApi(
      'POST',
      '/api/orders/create',
      {
        amount: exactAmount,
        currency: currency === '$' ? 'USD' : 'PEN',
        customer_name: customerEmail || productName.slice(0, 60),
        ttl_minutes: 5,
      },
      cfg
    );

    if (!ext.skipped) {
      if (!ext.ok) {
        return res.status(502).json({
          error: ext.data?.error || ext.data?.message || `Error del verificador (${ext.status})`,
        });
      }
      const extOrder = ext.data?.order || ext.data || {};
      if (extOrder.order_id || extOrder.id) {
        orderCode = String(extOrder.order_id || extOrder.id);
      }
      if (extOrder.amount !== undefined && !Number.isNaN(Number(extOrder.amount))) {
        exactAmount = Number(Number(extOrder.amount).toFixed(2));
        chosenCents = Number((exactAmount - baseAmount).toFixed(2));
      }
      if (extOrder.expires_at) {
        const parsedExp = new Date(extOrder.expires_at).getTime();
        if (!Number.isNaN(parsedExp)) expiresAt = parsedExp;
      }
    }

    const newOrder = {
      id: `auto_${now}_${Math.random().toString(36).slice(2, 6)}`,
      orderCode,
      order_id: orderCode,
      funnelId,
      funnelName: productName,
      slug: funnel?.slug || body.slug || '',
      customerEmail,
      emailConsent: body.emailConsent !== false,
      customerName: customerEmail ? customerEmail.split('@')[0] : `Pedido ${orderCode}`,
      customerContact: customerEmail,
      offerTitle: `${offerTitle} (${channel.toUpperCase()})`,
      baseAmount,
      cents: chosenCents,
      amount: exactAmount,
      currency,
      channel,
      deliveryUrl,
      status: 'pendiente_auto',
      expiresAt,
      createdAt: new Date(now).toISOString(),
    };

    orders.unshift(newOrder);
    await writeOrders(orders);
    if (customerEmail && newOrder.emailConsent !== false) {
      await upsertRemarketingContact({
        email: customerEmail,
        funnelName: newOrder.funnelName,
        offerTitle: newOrder.offerTitle,
        slug: newOrder.slug,
        status: 'abandono',
      });
    }

    res.status(201).json({
      order_id: orderCode,
      orderCode,
      baseAmount,
      cents: chosenCents,
      exactAmount,
      currency,
      channel,
      productName,
      offerTitle,
      expiresAt,
      expires_at: new Date(expiresAt).toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: 'Error al generar orden de pago automático', details: err.message });
  }
});

// AutoPay: Update customer email or channel on existing pending order
app.patch('/api/autopay/order/:orderCode', async (req, res) => {
  try {
    const orders = await readOrders();
    const idx = orders.findIndex((o) => o.orderCode === req.params.orderCode);
    if (idx === -1) return res.status(404).json({ error: 'Orden no encontrada' });
    const { customerEmail, emailConsent, channel } = req.body || {};
    if (customerEmail !== undefined) {
      const clean = String(customerEmail).trim().toLowerCase();
      orders[idx].customerEmail = clean;
      orders[idx].customerContact = clean;
      if (clean) orders[idx].customerName = clean.split('@')[0];
    }
    if (emailConsent !== undefined) orders[idx].emailConsent = Boolean(emailConsent);
    if (channel === 'yape' || channel === 'plin') orders[idx].channel = channel;
    await writeOrders(orders);
    if (orders[idx].customerEmail && orders[idx].emailConsent !== false) {
      const isPaid = orders[idx].status === 'pagado_auto' || orders[idx].status === 'verificado' || orders[idx].status === 'enviado';
      await upsertRemarketingContact({
        email: orders[idx].customerEmail,
        funnelName: orders[idx].funnelName,
        offerTitle: orders[idx].offerTitle,
        slug: orders[idx].slug,
        status: isPaid ? 'comprador' : 'abandono',
      });
      if (isPaid && !orders[idx].deliveryEmailSent) {
        maybeSendAutoDeliveryEmail(orders[idx]).then(async (sent) => {
          if (sent) {
            const latest = await readOrders();
            const i2 = latest.findIndex((o) => o.orderCode === orders[idx].orderCode);
            if (i2 !== -1) {
              latest[i2].deliveryEmailSent = true;
              await writeOrders(latest);
            }
          }
        }).catch(() => {});
      }
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Error al actualizar orden', details: err.message });
  }
});

async function checkAndConfirmOrder(orderCode) {
  const orders = await readOrders();
  const idx = orders.findIndex((o) => o.orderCode === orderCode || o.order_id === orderCode);
  if (idx === -1) return { notFound: true };

  const ord = orders[idx];
  const alreadyPaid = ord.status === 'pagado_auto' || ord.status === 'verificado' || ord.status === 'enviado';
  if (alreadyPaid) {
    return {
      orderCode: ord.orderCode,
      status: 'ACCEPTED',
      verified: true,
      exactAmount: ord.amount,
      currency: ord.currency,
      productName: ord.funnelName,
      deliveryUrl: ord.deliveryUrl || '',
      expiresAt: ord.expiresAt,
    };
  }

  // Consult external verificador-de-pago.vercel.app/api/orders/{order_id}/confirm
  const ext = await callVerificadorApi('POST', `/api/orders/${encodeURIComponent(ord.orderCode)}/confirm`);
  let extStatus = 'PENDING';
  let extVerified = false;
  let extMessage = '';

  if (!ext.skipped && ext.data) {
    const payload = ext.data.order || ext.data;
    extStatus = String(payload.status || (payload.verified ? 'ACCEPTED' : 'PENDING')).toUpperCase();
    extVerified =
      extStatus === 'ACCEPTED' ||
      payload.verified === true ||
      payload.verified === 'true' ||
      payload.verified === 1;
    extMessage = payload.message || payload.error || ext.data.message || ext.data.error || '';
    if (extVerified) {
      orders[idx].status = 'pagado_auto';
      orders[idx].verifiedAt = new Date().toISOString();
      await writeOrders(orders);
      if (orders[idx].customerEmail && orders[idx].emailConsent !== false) {
        upsertRemarketingContact({
          email: orders[idx].customerEmail,
          funnelName: orders[idx].funnelName,
          offerTitle: orders[idx].offerTitle,
          slug: orders[idx].slug,
          status: 'comprador',
        });
      }
      if (!orders[idx].deliveryEmailSent) {
        maybeSendAutoDeliveryEmail(orders[idx]).then(async (sent) => {
          if (sent) {
            const latest = await readOrders();
            const i2 = latest.findIndex((o) => o.orderCode === orders[idx].orderCode);
            if (i2 !== -1) {
              latest[i2].deliveryEmailSent = true;
              await writeOrders(latest);
            }
          }
        }).catch(() => {});
      }
    }
  }

  return {
    orderCode: ord.orderCode,
    status: extVerified ? 'ACCEPTED' : extStatus,
    verified: extVerified,
    message: extMessage,
    exactAmount: ord.amount,
    currency: ord.currency,
    productName: ord.funnelName,
    deliveryUrl: ord.deliveryUrl || '',
    expiresAt: ord.expiresAt,
  };
}

// AutoPay: Poll payment verification status (queries verificador-de-pago.vercel.app)
app.get('/api/autopay/status/:orderCode', async (req, res) => {
  try {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    const result = await checkAndConfirmOrder(req.params.orderCode);
    if (result.notFound) return res.status(404).json({ error: 'Orden no encontrada' });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Error al consultar estado', details: err.message });
  }
});

// AutoPay: Immediate manual check ("Ya pagué" button)
app.post('/api/autopay/confirm/:orderCode', async (req, res) => {
  try {
    const result = await checkAndConfirmOrder(req.params.orderCode);
    if (result.notFound) return res.status(404).json({ error: 'Orden no encontrada' });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Error al confirmar pago', details: err.message });
  }
});

// AutoPay Webhook: External app/service verifies payment using API Key & API Secret + exactAmount or orderCode
app.post('/api/autopay/webhook', async (req, res) => {
  try {
    const cfg = await readAutoPayConfig();
    const isAdmin = isAdminAuthenticated(req);
    const reqKey = String(req.headers['x-api-key'] || req.body?.apiKey || '').trim();
    const reqSecret = String(req.headers['x-api-secret'] || req.body?.apiSecret || '').trim();

    if (!isAdmin) {
      if (!cfg.apiKey || !cfg.apiSecret) {
        return res.status(403).json({ error: 'Verificación automática no configurada (falta API Key / API Secret).' });
      }
      if (reqKey !== cfg.apiKey || reqSecret !== cfg.apiSecret) {
        return res.status(401).json({ error: 'API Key o API Secret inválidos.' });
      }
    }

    const { orderCode = '', amount } = req.body || {};
    const orders = await readOrders();
    const now = Date.now();
    let idx = -1;

    if (orderCode) {
      idx = orders.findIndex((o) => o.orderCode === String(orderCode).trim());
    }
    if (idx === -1 && amount !== undefined) {
      const targetAmt = Number(amount).toFixed(2);
      idx = orders.findIndex(
        (o) =>
          o.status === 'pendiente_auto' &&
          Number(o.amount).toFixed(2) === targetAmt &&
          Number(o.expiresAt || 0) > now - 5 * 60 * 1000
      );
    }

    if (idx === -1) {
      return res.status(404).json({ error: 'No se encontró un pedido pendiente coincidente.' });
    }

    orders[idx].status = 'pagado_auto';
    orders[idx].verifiedAt = new Date().toISOString();
    await writeOrders(orders);
    if (orders[idx].customerEmail && orders[idx].emailConsent !== false) {
      upsertRemarketingContact({
        email: orders[idx].customerEmail,
        funnelName: orders[idx].funnelName,
        offerTitle: orders[idx].offerTitle,
        slug: orders[idx].slug,
        status: 'comprador',
      });
    }
    if (!orders[idx].deliveryEmailSent) {
      maybeSendAutoDeliveryEmail(orders[idx]).then(async (sent) => {
        if (sent) {
          const latest = await readOrders();
          const i2 = latest.findIndex((o) => o.orderCode === orders[idx].orderCode);
          if (i2 !== -1) {
            latest[i2].deliveryEmailSent = true;
            await writeOrders(latest);
          }
        }
      }).catch(() => {});
    }

    res.json({
      ok: true,
      verified: true,
      orderCode: orders[idx].orderCode,
      amount: orders[idx].amount,
      productName: orders[idx].funnelName,
    });
  } catch (err) {
    res.status(500).json({ error: 'Error en verificación automática', details: err.message });
  }
});

// Remarketing: list unique captured customer emails (merges persistent remarketing contacts + orders, respecting consent & unsubscribe)
app.get('/api/remarketing/emails', requireAdmin, async (req, res) => {
  try {
    const [contacts, orders, unsubList] = await Promise.all([
      readRemarketingContacts(),
      readOrders(),
      readUnsubscribed(),
    ]);
    const unsubSet = new Set(unsubList.map((e) => String(e).toLowerCase()));
    const map = new Map();

    for (const c of contacts) {
      const raw = String(c.email || '').trim().toLowerCase();
      if (!raw || !raw.includes('@') || unsubSet.has(raw)) continue;
      map.set(raw, {
        email: raw,
        lastProduct: c.lastProduct || 'Producto',
        lastOffer: c.lastOffer || '',
        lastSlug: c.lastSlug || '',
        lastDate: c.lastDate || new Date().toISOString(),
        status: c.status === 'comprador' ? 'comprador' : 'abandono',
        count: c.count || 1,
      });
    }

    for (const ord of orders) {
      if (ord.emailConsent === false) continue;
      const raw = (ord.customerEmail || ord.customerContact || '').trim().toLowerCase();
      if (!raw || !raw.includes('@') || unsubSet.has(raw)) continue;
      const ordStatus =
        ord.status === 'pagado_auto' || ord.status === 'verificado' || ord.status === 'enviado' || ord.status === 'pendiente'
          ? 'comprador'
          : 'abandono';
      if (!map.has(raw)) {
        map.set(raw, {
          email: raw,
          lastProduct: ord.funnelName || 'Producto',
          lastOffer: ord.offerTitle || '',
          lastSlug: ord.slug || '',
          lastDate: ord.createdAt,
          status: ordStatus,
          count: 1,
        });
      } else {
        const item = map.get(raw);
        if (ordStatus === 'comprador') item.status = 'comprador';
      }
    }
    res.json(Array.from(map.values()));
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener correos', details: err.message });
  }
});

// Public One-Click Unsubscribe endpoint (Required by Google/Gmail Bulk Sender Guidelines)
app.all('/api/remarketing/unsubscribe', async (req, res) => {
  try {
    const email = String(req.query.email || req.body?.email || '').trim().toLowerCase();
    if (email && email.includes('@')) {
      const list = await readUnsubscribed();
      if (!list.includes(email)) {
        list.push(email);
        await writeUnsubscribed(list);
      }
    }
    if (req.method === 'POST') {
      return res.status(200).json({ ok: true, unsubscribed: email });
    }
    res.send(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Suscripción cancelada</title></head><body style="font-family:Arial,sans-serif;background:#f8fafc;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:16px;"><div style="background:#fff;padding:32px;border-radius:16px;max-width:420px;text-align:center;box-shadow:0 10px 25px rgba(0,0,0,0.08);"><h2 style="color:#0f172a;margin:0 0 8px;">✅ Suscripción cancelada</h2><p style="color:#475569;font-size:14px;line-height:1.5;">El correo <strong>${email.replace(/</g, '&lt;')}</strong> ha sido removido de nuestra lista. No volverás a recibir correos promocionales.</p></div></body></html>`);
  } catch (err) {
    res.status(500).send('Error al procesar la baja.');
  }
});

// Remarketing SMTP & Auto-Delivery Email config (admin)
app.get('/api/remarketing/smtp', requireAdmin, async (req, res) => {
  try {
    const cfg = await readSmtp();
    if (!cfg) {
      return res.json({
        configured: false,
        host: 'smtp.gmail.com',
        port: 465,
        user: '',
        fromName: 'Ofertas Exclusivas',
        autoSendDeliveryEmail: false,
      });
    }
    res.json({
      configured: Boolean(cfg.user && cfg.pass),
      host: cfg.host || 'smtp.gmail.com',
      port: cfg.port || 465,
      user: cfg.user || '',
      fromName: cfg.fromName || 'Ofertas Exclusivas',
      autoSendDeliveryEmail: Boolean(cfg.autoSendDeliveryEmail),
    });
  } catch (err) {
    res.status(500).json({ error: 'Error al leer SMTP', details: err.message });
  }
});

app.post('/api/remarketing/smtp', requireAdmin, async (req, res) => {
  try {
    const {
      host = 'smtp.gmail.com',
      port = 465,
      user = '',
      pass = '',
      fromName = 'Ofertas Exclusivas',
      autoSendDeliveryEmail,
    } = req.body || {};
    const existing = (await readSmtp()) || {};
    const next = {
      host: String(host).trim(),
      port: Number(port) || 465,
      user: String(user).trim(),
      pass: pass ? String(pass) : existing.pass || '',
      fromName: String(fromName).trim(),
      autoSendDeliveryEmail:
        autoSendDeliveryEmail !== undefined
          ? Boolean(autoSendDeliveryEmail)
          : Boolean(existing.autoSendDeliveryEmail),
    };
    await writeSmtp(next);
    res.json({
      ok: true,
      configured: Boolean(next.user && next.pass),
      autoSendDeliveryEmail: next.autoSendDeliveryEmail,
    });
  } catch (err) {
    res.status(500).json({ error: 'Error al guardar SMTP', details: err.message });
  }
});

// Remarketing: Generate anti-spam persuasive email copy by segment & funnel
app.post('/api/remarketing/generate-copy', requireAdmin, async (req, res) => {
  try {
    const { funnelId = '', segment = 'todos' } = req.body || {};
    const funnels = await readFunnels();
    const fnl = funnels.find((f) => f.id === funnelId) || funnels[0];
    if (!fnl) {
      return res.status(404).json({ error: 'No hay embudos disponibles.' });
    }
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const url = `${baseUrl}/f/${fnl.slug}`;
    const title = fnl.hero?.headline || fnl.name;
    const sub = fnl.hero?.subheadline || '';
    const curr = fnl.pricing?.currency || 'S/';
    const price = fnl.pricing?.offerPrice || '';

    let subject = `Acceso especial hoy: ${fnl.name} (${curr} ${price})`;
    let message = '';

    if (segment === 'abandono') {
      subject = `¿Tuviste algún inconveniente con tu acceso a ${fnl.name}?`;
      message = `¡Hola!\n\nVimos que hace poco estuviste a un paso de obtener "${title}", pero no llegaste a completar tu pago.\n\nSi tuviste alguna duda con Yape o Plin, recuerda que el sistema verifica tu transferencia en segundos y te entrega tu enlace de descarga al instante.\n\n👉 Retoma tu acceso aquí con el precio especial de ${curr} ${price}:\n${url}\n\nSi necesitas ayuda, responde este correo y te asistimos de inmediato.`;
    } else if (segment === 'comprador') {
      subject = `Por ser cliente: acceso preferencial a ${fnl.name}`;
      message = `¡Hola!\n\nGracias por haber confiado en nosotros anteriormente. Por ser parte de nuestra comunidad de clientes, te compartimos este nuevo material digital que complementa lo que ya tienes:\n\n✨ ${title}\n${sub ? `\n${sub}\n` : ''}\n⚡ Precio especial para clientes: ${curr} ${price} (descarga inmediata por Yape / Plin)\n\nMíralo aquí antes de que cierre la oferta:\n${url}`;
    } else {
      subject = `Disponible hoy: ${fnl.name} por ${curr} ${price}`;
      message = `¡Hola!\n\nQueremos compartir contigo uno de nuestros materiales digitales más solicitados:\n\n👉 ${title}\n${sub ? `\n${sub}\n` : ''}\n⚡ Acceso inmediato por ${curr} ${price} pagando con Yape o Plin (entrega automática al instante).\n\nRevisa todos los detalles aquí:\n${url}`;
    }

    res.json({ ok: true, subject, message, funnelUrl: url });
  } catch (err) {
    res.status(500).json({ error: 'Error al generar correo', details: err.message });
  }
});

// Remarketing: send campaign emails via configured SMTP (admin, Google/Gmail anti-spam compliant)
app.post('/api/remarketing/send', requireAdmin, async (req, res) => {
  try {
    const { emails = [], subject = '', message = '', funnelUrl = '' } = req.body || {};
    const unsubSet = new Set((await readUnsubscribed()).map((e) => String(e).toLowerCase()));
    const validEmails = emails
      .map((e) => String(e || '').trim().toLowerCase())
      .filter((e) => e.includes('@') && !unsubSet.has(e));
    if (validEmails.length === 0) {
      return res.status(400).json({ error: 'No hay correos activos/suscritos seleccionados.' });
    }
    if (!subject.trim() || !message.trim()) {
      return res.status(400).json({ error: 'El asunto y el mensaje son obligatorios.' });
    }
    const cfg = await readSmtp();
    if (!cfg || !cfg.user || !cfg.pass) {
      return res.status(400).json({ error: 'Configura primero tu correo SMTP (ej. Gmail + Contraseña de aplicación) para enviar directo.' });
    }

    const transporter = nodemailer.createTransport({
      host: cfg.host || 'smtp.gmail.com',
      port: Number(cfg.port) || 465,
      secure: Number(cfg.port) === 465,
      auth: { user: cfg.user, pass: cfg.pass },
    });

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const safeBody = message
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    let sentCount = 0;
    for (let i = 0; i < validEmails.length; i++) {
      const to = validEmails[i];
      const unsubUrl = `${baseUrl}/api/remarketing/unsubscribe?email=${encodeURIComponent(to)}`;
      const htmlBody = `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff;">
          <div style="white-space: pre-line; font-size: 15px; line-height: 1.6; color: #1e293b;">${safeBody}</div>
          ${
            funnelUrl
              ? `<div style="margin-top: 24px; text-align: center;">
                  <a href="${funnelUrl}" style="display: inline-block; background: #16a34a; color: #ffffff; font-weight: bold; text-decoration: none; padding: 14px 28px; border-radius: 12px; font-size: 16px;">VER OFERTA EXCLUSIVA AHORA →</a>
                 </div>`
              : ''
          }
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 28px 0 14px;" />
          <p style="font-size: 11px; color: #64748b; text-align: center; margin: 0; line-height: 1.5;">
            Recibes este mensaje porque registraste tu correo en una compra o consulta previa.<br/>
            <a href="${unsubUrl}" style="color: #64748b; text-decoration: underline;">Cancelar suscripción / No recibir más correos</a>
          </p>
        </div>
      `;

      await transporter.sendMail({
        from: `"${cfg.fromName || 'Ofertas Exclusivas'}" <${cfg.user}>`,
        replyTo: cfg.user,
        to,
        subject: subject.trim(),
        text: `${message}${funnelUrl ? `\n\nVer oferta: ${funnelUrl}` : ''}\n\n---\nCancelar suscripción: ${unsubUrl}`,
        html: htmlBody,
        headers: {
          'List-Unsubscribe': `<${unsubUrl}>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
      });
      sentCount += 1;
      // Throttle 1.2s between messages to avoid Gmail burst-rate spam triggers
      if (i < validEmails.length - 1) {
        await new Promise((r) => setTimeout(r, 1200));
      }
    }

    res.json({ ok: true, sentCount });
  } catch (err) {
    res.status(500).json({ error: `Error al enviar correos: ${err.message}` });
  }
});

// Free & Open AI Funnel Generator (admin)
app.post('/api/ai/generate-funnel', requireAdmin, async (req, res) => {
  const { productTitle, currency = 'S/', adReference = '', angle = 'oferta', targetPrice = '' } = req.body || {};
  const rawTitle = String(productTitle || '').trim();
  if (!rawTitle) {
    return res.status(400).json({ error: 'Escribe el nombre o tema de tu producto.' });
  }
  // Clean slug-like dashes if user typed e.g. "mega-pack-de-25000-amigurumis"
  const title = rawTitle.includes('-') && !rawTitle.includes(' ')
    ? rawTitle
        .split('-')
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ')
    : rawTitle;

  const parsedTargetPrice = Number(targetPrice);
  const hasTargetPrice = Number.isFinite(parsedTargetPrice) && parsedTargetPrice > 0;

  const angleDescriptions = {
    dolor: 'ÁNGULO DOLOR/PROBLEMA: Abre atacando la frustración o pérdida de tiempo que sufre el cliente sin este producto, y preséntalo como la solución inmediata.',
    oferta: 'ÁNGULO OFERTA IRRESISTIBLE: Enfócate en el descuento único por tiempo limitado, el ahorro masivo frente al precio normal y los bonos incluidos hoy.',
    transformacion: 'ÁNGULO TRANSFORMACIÓN/BENEFICIO: Enfócate en el resultado deseado que el cliente logrará hoy mismo de forma fácil y rápida.',
    autoridad: 'ÁNGULO MEGA PACK / COLECCIÓN PRO: Resalta la cantidad masiva de contenido/calidad, orden profesional y el valor total acumulado por una fracción del precio.',
  };
  const selectedAngleInstruction = angleDescriptions[angle] || angleDescriptions.oferta;

  // Try fetching brief public context via DuckDuckGo Instant Answer API (free, no key)
  let webContext = '';
  try {
    const ddgCtrl = new AbortController();
    const ddgTimer = setTimeout(() => ddgCtrl.abort(), 3500);
    const ddgRes = await fetch(
      `https://api.duckduckgo.com/?q=${encodeURIComponent(title)}&format=json&no_html=1&skip_disambig=1`,
      { signal: ddgCtrl.signal }
    );
    clearTimeout(ddgTimer);
    if (ddgRes.ok) {
      const ddg = await ddgRes.json();
      if (ddg?.AbstractText) {
        webContext = ddg.AbstractText.slice(0, 350);
      }
    }
  } catch {
    // Context lookup is optional
  }

  const prompt = `Eres un experto senior en embudos de venta directa para Meta Ads y TikTok Ads en Perú/Latam (cobro por Yape y entrega/verificación por WhatsApp).

PRODUCTO A VENDER: "${title}"
MONEDA: "${currency}"
${hasTargetPrice ? `PRECIO DE OFERTA OBJETIVO: ${currency} ${parsedTargetPrice} (el precio normal "originalPrice" debe ser significativamente mayor para mostrar un gran ahorro, y el Pack Pro debe costar aprox 1.6x-2x del precio objetivo con muchos más bonos).` : ''}
${selectedAngleInstruction}
${webContext ? `CONTEXTO DEL PRODUCTO: "${webContext}"` : ''}
${adReference ? `REFERENCIA DE ANUNCIO (Meta/TikTok Ads): "${adReference}"` : ''}

REGLAS DE COPYWRITING DE ALTO IMPACTO:
- El "headline" NO debe ser solo el nombre del producto; debe ser un GANCHO (hook) magnético que detenga el scroll de alguien que viene de TikTok Ads o Meta Ads (con beneficio claro o número concreto).
- El "buyButtonText" debe ser en primera persona o acción urgente (ej. "¡QUIERO MI ACCESO HOY!" o "¡SÍ, LO QUIERO CON YAPE!").
- El "valueStack" debe listar 3 elementos concretos y atractivos que el cliente recibe hoy con "${title}".
- PROHIBIDO usar frases inseguras o evasivas como "anunciado con", "consulta con el vendedor el formato" o "consulta antes de comprar". Habla con total seguridad y claridad.
- Si es un producto DIGITAL (ebooks, PDFs, packs): especifica claramente el formato (PDFs/guías descargables), idioma (100% en español), compatibilidad (celular, tablet o PC) y entrega inmediata. En testimonios para Perú (moneda S/) usa ciudades reales de Perú (Lima, Arequipa, Trujillo, Cusco).

PASO 1 (OBLIGATORIO): Analiza qué es exactamente "${title}":
- ¿Es un PRODUCTO DIGITAL (ej. skills de Claude/IA, prompts, packs de amigurumis en PDF, ebooks, plantillas, cursos, software, archivos descargables)?
  -> Si es DIGITAL: TODO el embudo debe hablar de ENTREGA INMEDIATA DIGITAL (archivos, PDFs, instrucciones, prompts, acceso por enlace/WhatsApp al instante tras enviar la captura de Yape). ¡PROHIBIDO mencionar envíos físicos, courier, Lima/provincias o "1 Unidad / 2 Unidades"! Las ofertas deben ser niveles digitales (ej. "Pack Esencial" vs "Mega Pack Pro + Bonos/Actualizaciones").
- ¿Es un PRODUCTO FÍSICO (ej. audífonos, proyector, ropa, cosmético, gadget)?
  -> Si es FÍSICO: habla de envío rápido, packs por cantidad o combos, y garantía física.
- ¿Es un SERVICIO / MENTORÍA?
  -> Adapta ofertas a sesiones, planes o cupos.

PASO 2 (COLORES DE MARCA): Elige primaryColor y ctaColor según la marca o nicho real de "${title}":
- Ejemplos: Claude/Anthropic -> primaryColor "#D97757" (terracota Claude) o "#1F1E1D", ctaColor "#16A34A"; Amigurumis/Manualidades/Belleza -> primaryColor "#DB2777" o "#9333EA", ctaColor "#0D9488"; Tech/Gaming -> "#1D4ED8" o "#0F172A"; Fitness -> "#EA580C". Nunca uses siempre el mismo color.

Devuelve ÚNICAMENTE un objeto JSON válido (sin markdown) con esta estructura:
{
  "productType": "digital" | "fisico" | "servicio",
  "name": "Nombre corto interno del embudo",
  "slug": "slug-url-limpio",
  "theme": {
    "primaryColor": "#hex",
    "ctaColor": "#hex",
    "accentColor": "#f59e0b"
  },
  "header": {
    "topBarText": "Texto MUY CORTO (máximo 42 caracteres, 5-7 palabras) para 1 sola línea en móvil, ej: 🔥 OFERTA ÚNICA HOY • ACCESO INMEDIATO"
  },
  "hero": {
    "badgeText": "Etiqueta corta llamativa (ej. ACCESO INMEDIATO -60% DCTO o OFERTA LIMITADA)",
    "headline": "Titular específico que explique claramente qué logra el comprador con ${title}",
    "subheadline": "Subtítulo específico mencionando qué incluye exactamente (archivos/instrucciones si es digital, o características si es físico) y pago rápido por Yape",
    "rating": 4.9,
    "reviewsCount": 264
  },
  "urgency": {
    "timerLabel": "Texto de urgencia acorde al producto",
    "stockRemaining": 7,
    "stockText": "Texto de cupos o unidades limitadas usando {stock}"
  },
  "pricing": {
    "originalPrice": 99,
    "offerPrice": 39,
    "discountBadge": "AHORRAS 60%",
    "offers": [
      {
        "id": "off_1",
        "title": "Opción 1 específica para ${title}",
        "subtitle": "Qué incluye exactamente esta opción",
        "price": 39,
        "originalPrice": 99,
        "badge": ""
      },
      {
        "id": "off_2",
        "title": "Opción 2 (Pack Completo / Más Vendido) específica para ${title}",
        "subtitle": "Qué bonos o extras incluye",
        "price": 59,
        "originalPrice": 179,
        "badge": "MÁS VENDIDO 🔥"
      }
    ]
  },
  "cta": {
    "buyButtonText": "Texto específico del botón de compra (ej. DESCARGAR AHORA CON YAPE o COMPRAR CON YAPE)",
    "buyButtonSubtext": "Subtexto de confianza acorde (ej. Entrega digital al instante tras verificar tu Yape)",
    "whatsappDirectText": "Texto botón dudas",
    "whatsappDirectMessage": "Mensaje de consulta específico sobre ${title}"
  },
  "payment": {
    "yapeInstructions": "Escanea el QR o yapea al número indicado por el monto exacto.",
    "proofButtonText": "Enviar captura de pago por WhatsApp",
    "proofMessageTemplate": "Hola! Acabo de yapear {monto} por \\"{producto}\\" ({oferta}). Adjunto mi captura para recibir mi pedido."
  },
  "content": {
    "benefits": [
      { "icon": "zap", "title": "Beneficio específico 1 de ${title}", "description": "Detalle real de qué incluye o resuelve" },
      { "icon": "shield", "title": "Beneficio específico 2 de ${title}", "description": "Detalle real de formato, calidad o soporte" },
      { "icon": "check", "title": "Beneficio específico 3 de ${title}", "description": "Detalle real de entrega o garantía" }
    ],
    "testimonials": [
      { "name": "Lucía M.", "city": "Lima", "rating": 5, "text": "Testimonio natural y específico de 1-2 líneas sobre cómo usó ${title} y qué le encantó" },
      { "name": "Camila R.", "city": "Arequipa", "rating": 5, "text": "Segundo testimonio natural y específico sobre ${title}" },
      { "name": "Andrea V.", "city": "Trujillo", "rating": 5, "text": "Tercer testimonio natural y específico sobre ${title}" }
    ],
    "REGLA_TESTIMONIOS": "Usa nombres propios reales (nunca pongas 'Testimonio de cliente'). Escribe exactamente 3 testimonios cortos y naturales. NUNCA incluyas advertencias como 'Reemplazar por una reseña real' ni menciones IA.",
    "faqs": [
      { "question": "Pregunta frecuente clave sobre ${title} (ej. formato/archivos o envío)", "answer": "Respuesta clara y específica" },
      { "question": "Segunda pregunta frecuente sobre cómo recibe tras pagar con Yape", "answer": "Respuesta clara y específica" }
    ],
    "guaranteeText": "Garantía acorde al tipo de producto",
    "fomoEnabled": true,
    "valueStack": [
      { "title": "Elemento principal incluido en ${title}", "value": "${currency} 79", "isFreeBonus": false },
      { "title": "Bono extra 1 incluido gratis hoy", "value": "${currency} 39", "isFreeBonus": true }
    ]
  }
}`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 22000);

    const aiRes = await fetch('https://text.pollinations.ai/openai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: 'openai',
        messages: [
          {
            role: 'system',
            content:
              'Eres un copywriter experto en Meta Ads y TikTok Ads. Nunca uses plantillas genéricas de productos físicos si el producto es digital. Responde únicamente con JSON válido.',
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.75,
        response_format: { type: 'json_object' },
      }),
    });
    clearTimeout(timeout);

    if (aiRes.ok) {
      const json = await aiRes.json();
      const rawContent = json?.choices?.[0]?.message?.content || '';
      const cleaned = rawContent.replace(/```json\s*|```/g, '').trim();
      const parsed = JSON.parse(cleaned);
      if (parsed && parsed.hero && parsed.pricing) {
        parsed.slug = sanitizeSlug(parsed.slug || title) || 'producto-oferta';
        if (parsed.content?.REGLA_TESTIMONIOS) delete parsed.content.REGLA_TESTIMONIOS;
        if (Array.isArray(parsed.content?.testimonials)) {
          const defaultNames = ['Lucía M.', 'Camila R.', 'Andrea V.'];
          parsed.content.testimonials = parsed.content.testimonials.slice(0, 3).map((t, idx) => ({
            ...t,
            name:
              !t.name || /testimonio|cliente|ejemplo/i.test(t.name)
                ? defaultNames[idx % defaultNames.length]
                : t.name,
            text: String(t.text || '')
              .replace(/Reemplazar por una reseña[^.]*\.?/gi, '')
              .replace(/\(?(generado con ia|reseña de ejemplo)\)?/gi, '')
              .trim(),
          }));
        }
        if (hasTargetPrice) {
          parsed.pricing.offerPrice = parsedTargetPrice;
          if (!parsed.pricing.originalPrice || parsed.pricing.originalPrice <= parsedTargetPrice) {
            parsed.pricing.originalPrice = Math.round(parsedTargetPrice * 3);
          }
          const pct = Math.round(((parsed.pricing.originalPrice - parsedTargetPrice) / parsed.pricing.originalPrice) * 100);
          const saved = (parsed.pricing.originalPrice - parsedTargetPrice).toFixed(2).replace(/\.00$/, '');
          parsed.pricing.discountBadge = `🔥 -${pct}% HOY • AHORRAS ${currency} ${saved}`;
        }
        return res.json({ source: 'pollinations-ai', data: parsed });
      }
    }
  } catch (err) {
    console.warn('Pollinations AI fallback triggered:', err.message);
  }

  // Smart context-aware fallback (Digital vs Physical + Brand Color Detection)
  const lower = title.toLowerCase();
  const isDigital =
    /(skill|claude|chatgpt|gpt|ia|ai|prompt|pack|mega pack|amigurumi|pdf|ebook|curso|plantilla|template|notion|excel|canva|software|archivo|manual|guia|guía|patrón|patron|digital|preset|plugin)/i.test(
      lower
    );

  let primaryColor = '#742384';
  let ctaColor = '#16a34a';
  if (/claude|anthropic/i.test(lower)) {
    primaryColor = '#D97757';
    ctaColor = '#1E1B18';
  } else if (/amigurumi|tejido|crochet|manualidad|belleza|skin|serum|maquillaje/i.test(lower)) {
    primaryColor = '#DB2777';
    ctaColor = '#0D9488';
  } else if (/fitness|gym|faja|proteina|deporte/i.test(lower)) {
    primaryColor = '#EA580C';
    ctaColor = '#16A34A';
  } else if (/proyector|tech|ia|ai|software|smart|audifono|gaming/i.test(lower)) {
    primaryColor = '#1D4ED8';
    ctaColor = '#16A34A';
  }

  const baseOfferPrice = hasTargetPrice ? parsedTargetPrice : isDigital ? 29 : 89;
  const baseOrigPrice = hasTargetPrice ? Math.round(parsedTargetPrice * 4) : isDigital ? 99 : 179;
  const proOfferPrice = hasTargetPrice ? Number((parsedTargetPrice * 1.8).toFixed(2)) : isDigital ? 49 : 149;
  const proOrigPrice = Math.round(proOfferPrice * 3.5);
  const pct = Math.round(((baseOrigPrice - baseOfferPrice) / baseOrigPrice) * 100);
  const saved = (baseOrigPrice - baseOfferPrice).toFixed(2).replace(/\.00$/, '');

  const slug = sanitizeSlug(title) || 'oferta-especial';
  const fallback = isDigital
    ? {
        productType: 'digital',
        name: `${title} — Embudo Pro`,
        slug,
        theme: { primaryColor, ctaColor, accentColor: '#f59e0b' },
        header: {
          topBarText: `⚡ OFERTA ÚNICA HOY • ACCESO INMEDIATO`,
        },
        hero: {
          badgeText: `OFERTA ÚNICA -${pct}% HOY`,
          headline:
            angle === 'dolor'
              ? `Deja de Perder Horas Buscando: Obtén ${title} Listo para Usar Hoy`
              : `¡Acceso Inmediato! Llévate ${title} Paso a Paso con Bonos Exclusivos`,
          subheadline: `Todo organizado y listo para descargar en tu celular o PC desde el primer minuto. Paga rápido con Yape y recíbelo al instante por WhatsApp.`,
          rating: 4.9,
          reviewsCount: 318,
        },
        urgency: {
          timerLabel: '¡Precio promocional de lanzamiento termina en:',
          stockRemaining: 9,
          stockText: '¡Solo {stock} cupos con acceso a precio de oferta hoy!',
        },
        pricing: {
          originalPrice: baseOrigPrice,
          offerPrice: baseOfferPrice,
          discountBadge: `🔥 -${pct}% HOY • AHORRAS ${currency} ${saved}`,
          offers: [
            {
              id: 'off_1',
              title: `${title} — Pack Esencial`,
              subtitle: 'Archivos principales + guía de inicio rápido',
              price: baseOfferPrice,
              originalPrice: baseOrigPrice,
              badge: '',
            },
            {
              id: 'off_2',
              title: `${title} — Mega Pack Pro + Bonos`,
              subtitle: 'Todo el contenido + recursos extra + actualizaciones de por vida',
              price: proOfferPrice,
              originalPrice: proOrigPrice,
              badge: 'MÁS VENDIDO 🔥',
            },
          ],
        },
        cta: {
          buyButtonText: 'OBTENER ACCESO INMEDIATO CON YAPE',
          buyButtonSubtext: 'Entrega digital al instante por WhatsApp tras verificar tu Yape',
          whatsappDirectText: `¿Dudas sobre ${title}? Escríbenos`,
          whatsappDirectMessage: `Hola, quiero saber qué archivos incluye ${title}.`,
        },
        payment: {
          yapeInstructions: 'Escanea el QR o yapea al número indicado por el monto exacto para recibir tu acceso digital.',
          proofButtonText: 'Enviar captura y recibir acceso por WhatsApp',
          proofMessageTemplate:
            'Hola! Acabo de yapear {monto} por "{producto}" ({oferta}). Adjunto mi captura para recibir el enlace de descarga.',
        },
        content: {
          benefits: [
            { icon: 'zap', title: 'Descarga Inmediata 24/7', description: `Recibe todos los archivos e instrucciones de ${title} minutos después de enviar tu captura.` },
            { icon: 'shield', title: 'Paso a Paso Claro y Ordenado', description: 'Material organizado y listo para aplicar desde el primer minuto en celular o PC.' },
            { icon: 'check', title: 'Acceso de Por Vida', description: 'Pago único sin mensualidades. Guarda los archivos y úsalos cuando quieras.' },
          ],
          testimonials: [
            { name: 'Carla M.', city: 'Lima', rating: 5, text: `Súper práctico ${title}. Apenas envié mi captura de Yape me pasaron el acceso y todo está muy bien explicado.` },
            { name: 'Diego R.', city: 'Arequipa', rating: 5, text: `El Mega Pack Pro vale totalmente la pena, los archivos e instrucciones me ahorraron muchísimo tiempo.` },
            { name: 'Sofía P.', city: 'Trujillo', rating: 5, text: `Excelente atención por WhatsApp, lo descargué en mi celular al instante y quedé encantada.` },
          ],
          faqs: [
            { question: `¿Cómo recibo ${title} después de yapear?`, answer: 'Al presionar "Enviar captura y recibir acceso por WhatsApp", verificamos tu Yape en minutos y te enviamos el enlace directo de descarga.' },
            { question: '¿Tengo que pagar envío o esperar días?', answer: 'No. Es un producto 100% digital: lo recibes al instante en tu WhatsApp o correo.' },
          ],
          guaranteeText: 'Acceso garantizado • Soporte directo por WhatsApp ante cualquier duda',
        },
      }
    : {
        productType: 'fisico',
        name: `${title} — Embudo Pro`,
        slug,
        theme: { primaryColor, ctaColor, accentColor: '#f59e0b' },
        header: {
          topBarText: `🔥 ENVÍO GRATIS SOLO HOY • PAGO YAPE`,
        },
        hero: {
          badgeText: 'OFERTA RELÁMPAGO -50% DCTO',
          headline: `${title} — Calidad Premium al Mejor Precio`,
          subheadline: `Descubre por qué cientos de personas ya eligieron ${title}. Pide hoy con descuento exclusivo y recíbelo rápido en tu domicilio.`,
          rating: 4.9,
          reviewsCount: 284,
        },
        urgency: {
          timerLabel: '⚡ ¡Esta oferta limitada termina en:',
          stockRemaining: 6,
          stockText: '¡Últimas {stock} unidades disponibles hoy!',
        },
        pricing: {
          originalPrice: baseOrigPrice,
          offerPrice: baseOfferPrice,
          discountBadge: `🔥 -${pct}% HOY • AHORRAS ${currency} ${saved}`,
          offers: [
            {
              id: 'off_1',
              title: `1x ${title}`,
              subtitle: 'Pack Individual • Entrega rápida',
              price: baseOfferPrice,
              originalPrice: baseOrigPrice,
              badge: '',
            },
            {
              id: 'off_2',
              title: `2x ${title} (Pack Dúo)`,
              subtitle: '¡El más elegido! Envío Express GRATIS',
              price: proOfferPrice,
              originalPrice: proOrigPrice,
              badge: 'MÁS VENDIDO 🔥',
            },
          ],
        },
        cta: {
          buyButtonText: '¡COMPRAR AHORA CON YAPE!',
          buyButtonSubtext: 'Verificación inmediata • Envío asegurado',
          whatsappDirectText: `¿Dudas sobre ${title}? Escríbenos`,
          whatsappDirectMessage: `Hola, estoy viendo la oferta de ${title} y tengo una consulta.`,
        },
        payment: {
          yapeInstructions: 'Escanea el código QR desde tu app Yape o yapea al número indicado por el monto exacto.',
          proofButtonText: 'Enviar captura de pago por WhatsApp',
          proofMessageTemplate:
            'Hola! Acabo de realizar mi pago por Yape de {monto} por "{producto}" ({oferta}). Adjunto mi captura de pago para verificación y envío.',
        },
        content: {
          benefits: [
            { icon: 'zap', title: 'Resultados Inmediatos', description: `Diseñado para darte el máximo rendimiento desde el primer día con ${title}.` },
            { icon: 'shield', title: 'Calidad Garantizada', description: 'Materiales seleccionados y revisados antes de cada envío.' },
            { icon: 'truck', title: 'Envío Rápido a Todo el País', description: 'Despacho prioritario apenas envíes tu captura de Yape por WhatsApp.' },
          ],
          testimonials: [
            { name: 'Valeria S.', city: 'Lima', rating: 5, text: `Pedí mi ${title} por Yape y al día siguiente ya lo tenía en casa. ¡100% recomendado!` },
            { name: 'Mateo G.', city: 'Trujillo', rating: 5, text: `Aproveché el Pack Dúo y la calidad superó mis expectativas.` },
            { name: 'Fernanda L.', city: 'Arequipa', rating: 5, text: `Llegó súper rápido y bien empaquetado. Volvería a comprar sin dudarlo.` },
          ],
          faqs: [
            { question: '¿Cómo confirmo mi compra luego de yapear?', answer: 'Presiona el botón "Enviar captura de pago por WhatsApp" debajo del QR y coordinamos tu entrega al instante.' },
            { question: '¿Cuánto demora en llegar?', answer: 'Lima Metropolitana en 24h hábiles y provincias entre 24 y 72 horas.' },
          ],
          guaranteeText: 'Garantía de 30 días • Compra 100% segura y verificada',
        },
      };

  res.json({ source: 'smart-fallback', data: fallback });
});

// Serve built frontend in production (with dynamic Open Graph tags for /f/:slug)
const distDir = path.join(__dirname, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir, { dotfiles: 'allow' }));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) {
      return next();
    }
    const indexPath = path.join(distDir, 'index.html');
    const match = req.path.match(/^\/f\/([^/]+)\/?$/);
    if (match) {
      (async () => {
        try {
          const slug = decodeURIComponent(match[1]);
          const funnels = await readFunnels();
          const funnel = funnels.find((f) => f.slug === slug);
          if (funnel) {
            let html = fs.readFileSync(indexPath, 'utf-8');
            const esc = (s) =>
              String(s || '')
                .replace(/&/g, '&amp;')
                .replace(/"/g, '&quot;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;');
            const ogTitle = esc(funnel.hero?.headline || funnel.name || 'Oferta Especial');
            const ogDesc = esc(funnel.hero?.subheadline || 'Aprovecha esta oferta limitada con pago rápido por Yape.');
            const ogImage = esc(funnel.hero?.imageUrl || '');
            const ogTags = `
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${ogTitle}" />
    <meta property="og:description" content="${ogDesc}" />
    ${ogImage ? `<meta property="og:image" content="${ogImage}" />` : ''}
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${ogTitle}" />
    <meta name="twitter:description" content="${ogDesc}" />
    ${ogImage ? `<meta name="twitter:image" content="${ogImage}" />` : ''}`;
            html = html
              .replace(/<title>.*?<\/title>/, `<title>${ogTitle}</title>`)
              .replace('</head>', `${ogTags}\n  </head>`);
            return res.send(html);
          }
        } catch {
          // Fallback to static index.html
        }
        res.sendFile(indexPath, { dotfiles: 'allow' });
      })();
      return;
    }
    res.sendFile(indexPath, { dotfiles: 'allow' });
  });
}

if (!IS_VERCEL) {
  app.listen(PORT, () => {
    ensureDataFile();
    console.log(`FunnelPro server running at http://localhost:${PORT}`);
  });
}

export default app;
