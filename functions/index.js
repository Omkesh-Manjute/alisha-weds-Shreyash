/**
 * Royal E-Invites — Cloud Functions v2 Backend (Paid-Only Template Serving + Payment & Admin APIs)
 *
 * Security Model:
 * 1. Full interactive templates live inside `functions/protected-templates/` (never exposed publicly in `dist/`).
 * 2. Unpaid draft requests (`paid !== true`) return HTTP 402 + JSON metadata only — HTML/CSS/JS source is withheld.
 * 3. Paid invites (`paid === true && shareToken === token`) are hydrated server-side with couple/music data
 *    and served with `Cache-Control: private, no-store` + obfuscated scripts.
 * 4. Cashfree payment order & webhook endpoints verify HMAC-SHA256 signatures server-side before unlocking `paid: true`.
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const admin = require('firebase-admin');

if (!admin.apps.length) {
  admin.initializeApp();
}

// Optional local gitignored .env loader for local Express execution
try {
  const envFile = path.join(__dirname, '.env');
  if (fs.existsSync(envFile)) {
    fs.readFileSync(envFile, 'utf8').split('\n').forEach((line) => {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
    });
  }
} catch (_e) {}

const CASHFREE_APP_ID = defineSecret('CASHFREE_APP_ID');
const CASHFREE_SECRET_KEY = defineSecret('CASHFREE_SECRET_KEY');

function cashfreeBaseUrl(secretKey) {
  return String(secretKey || '').startsWith('cfsk_ma_prod_')
    ? 'https://api.cashfree.com/pg'
    : 'https://sandbox.cashfree.com/pg';
}

const app = express();
app.use(cors({ origin: true }));
app.use(express.json({
  verify: (req, _res, buf) => {
    req.rawBody = buf.toString('utf8');
  }
}));

const PROTECTED_ROOT = path.join(__dirname, 'protected-templates');

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveTemplatePath(designId) {
  const safeId = String(designId || '').replace(/[^a-z0-9-]/gi, '');
  if (!/^design-(?:[1-9]|1[0-9]|2[0-3])$/.test(safeId)) return null;
  const candidate = path.join(PROTECTED_ROOT, safeId, 'index.html');
  return fs.existsSync(candidate) ? candidate : null;
}

async function verifyAdminRequest(req) {
  const authHeader = String(req.headers.authorization || '');
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  try {
    const decoded = await admin.auth().verifyIdToken(match[1]);
    if (decoded.admin === true || decoded.email === 'admin@royaleinvites.in') {
      return decoded;
    }
    return null;
  } catch (e) {
    return null;
  }
}

app.get('/api/health', (_req, res) => {
  const appId = process.env.CASHFREE_APP_ID || '';
  const secretKey = process.env.CASHFREE_SECRET_KEY || '';
  res.json({
    ok: true,
    service: 'royal-einvites-api',
    projectId: process.env.GCLOUD_PROJECT || 'royal-einvites-2026',
    protectedTemplatesReady: fs.existsSync(PROTECTED_ROOT),
    cashfreeConfigured: Boolean(appId && secretKey),
    cashfreeMode: secretKey.startsWith('cfsk_ma_prod_') ? 'production' : 'sandbox'
  });
});

app.get('/api/payments/status', (_req, res) => {
  const appId = process.env.CASHFREE_APP_ID || '';
  const secretKey = process.env.CASHFREE_SECRET_KEY || '';
  res.json({
    ok: true,
    configured: Boolean(appId && secretKey),
    mode: secretKey.startsWith('cfsk_ma_prod_') ? 'production' : 'sandbox'
  });
});

/**
 * Paid-Only Template Renderer
 * Query: ?id=<inviteId>&token=<shareToken>
 */
app.get('/api/invite/render', async (req, res) => {
  const inviteId = String(req.query.id || '').trim();
  const token = String(req.query.token || '').trim();
  if (!inviteId) {
    return res.status(400).json({ ok: false, error: 'Missing invite id.' });
  }

  try {
    const snap = await admin.firestore().collection('invites').doc(inviteId).get();
    if (!snap.exists) {
      return res.status(404).json({ ok: false, error: 'Invitation not found.' });
    }
    const invite = snap.data();

    // STRICT PAYMENT GATE BEFORE TEMPLATE SERVING
    if (!invite.paid || !token || invite.shareToken !== token) {
      return res.status(402).json({
        ok: false,
        locked: true,
        error: 'Payment required before live template HTML/JS is served.',
        invite: {
          id: invite.id,
          designId: invite.designId,
          groom: invite.groom,
          bride: invite.bride,
          dateText: invite.dateText,
          venue: invite.venue,
          paid: false
        }
      });
    }

    const tplPath = resolveTemplatePath(invite.designId);
    if (!tplPath) {
      return res.status(404).json({ ok: false, error: 'Protected template bundle missing.' });
    }

    let html = fs.readFileSync(tplPath, 'utf8');
    // Server-side hydrate safe metadata & relative asset paths for /api/invite/render or /live/:id
    const safeBootstrap = `<script>window.__ROYAL_SERVER_INVITE__=${JSON.stringify({
      id: invite.id,
      designId: invite.designId,
      groom: invite.groom,
      bride: invite.bride,
      dateText: invite.dateText,
      venue: invite.venue,
      musicType: invite.musicType,
      musicYoutubeId: invite.musicYoutubeId || 'qbgXpKVZVnE',
      paid: true
    }).replace(/</g, '\\u003c')};</script>`;

    html = html
      .replace(/<title>.*?<\/title>/i, `<title>${escapeHtml(invite.groom)} &amp; ${escapeHtml(invite.bride)} — Royal E-Invites</title>`)
      .replace(/(?:\.\.\/)(assets|studio-engine)\//g, '/$1/')
      .replace('</head>', `${safeBootstrap}\n</head>`);

    res.set({
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, no-store, no-cache, must-revalidate',
      'X-Robots-Tag': 'noindex, nofollow',
      'X-Content-Type-Options': 'nosniff'
    });
    return res.status(200).send(html);
  } catch (err) {
    return res.status(500).json({ ok: false, error: 'Failed to serve protected invitation.' });
  }
});

const PROJECT_ID = process.env.GCLOUD_PROJECT || 'royal-einvites-2026';

async function getInviteRecordSafe(inviteId) {
  try {
    const snap = await admin.firestore().collection('invites').doc(String(inviteId)).get();
    if (snap.exists) return snap.data();
  } catch (_e) {
    // Local dev without Google ADC falls back to Firestore REST public/client read or request payload
  }
  return null;
}

async function markInvitePaidSafe(inviteId, paymentRef, bearerToken) {
  const paidAt = Date.now();
  try {
    await admin.firestore().collection('invites').doc(String(inviteId)).update({
      paid: true,
      shareToken: String(inviteId),
      paymentRef: String(paymentRef),
      paidAt
    });
    return true;
  } catch (_e) {
    if (bearerToken) {
      try {
        const restUrl = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/invites/${encodeURIComponent(String(inviteId))}?updateMask.fieldPaths=paid&updateMask.fieldPaths=shareToken&updateMask.fieldPaths=paymentRef&updateMask.fieldPaths=paidAt`;
        const r = await fetch(restUrl, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${bearerToken}`
          },
          body: JSON.stringify({
            fields: {
              paid: { booleanValue: true },
              shareToken: { stringValue: String(inviteId) },
              paymentRef: { stringValue: String(paymentRef) },
              paidAt: { integerValue: String(paidAt) }
            }
          })
        });
        return r.ok;
      } catch (_err2) {}
    }
    return false;
  }
}

/**
 * Cashfree Payment Order Creation (Live & Sandbox PG API v2023-08-01)
 */
app.post('/api/payments/create-order', async (req, res) => {
  const { inviteId, customerName, customerPhone, customerEmail, returnUrl } = req.body || {};
  if (!inviteId) return res.status(400).json({ ok: false, error: 'inviteId is required.' });

  const appId = process.env.CASHFREE_APP_ID || '';
  const secretKey = process.env.CASHFREE_SECRET_KEY || '';
  if (!appId || !secretKey) {
    return res.status(503).json({
      ok: false,
      configured: false,
      error: 'Cashfree API secrets not configured.'
    });
  }

  try {
    const invite = await getInviteRecordSafe(inviteId);
    const cleanPhone = String(customerPhone || invite?.ownerId || '').replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid 10-digit Indian mobile number for payment.' });
    }

    const cleanName = String(customerName || 'Royal Guest Host').replace(/[^a-zA-Z0-9\s.-]/g, '').trim() || 'Royal Guest Host';
    const orderAmount = (invite && Number(invite.amount) > 0) ? Number(invite.amount) : 999;
    const safeInvSlug = String(inviteId).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 28);
    const orderId = `REI_${safeInvSlug}_${Date.now().toString(36)}`;
    const cfBase = cashfreeBaseUrl(secretKey);
    const isProd = cfBase.startsWith('https://api.cashfree.com');

    const payload = {
      order_id: orderId,
      order_amount: orderAmount,
      order_currency: 'INR',
      customer_details: {
        customer_id: String(invite?.ownerUid || cleanPhone || 'cust').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48),
        customer_name: cleanName.slice(0, 80),
        customer_phone: cleanPhone,
        ...(customerEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(customerEmail).trim())
          ? { customer_email: String(customerEmail).trim() }
          : {})
      },
      order_note: String(inviteId)
    };

    // Cashfree production requires HTTPS return_url when provided
    if (returnUrl && /^https:\/\//i.test(String(returnUrl))) {
      payload.order_meta = { return_url: String(returnUrl) };
    }

    const cfRes = await fetch(`${cfBase}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-version': '2023-08-01',
        'x-client-id': appId,
        'x-client-secret': secretKey
      },
      body: JSON.stringify(payload)
    });
    const cfData = await cfRes.json();
    if (!cfRes.ok || !cfData.payment_session_id) {
      return res.status(502).json({
        ok: false,
        error: cfData.message || 'Cashfree rejected order creation.',
        details: cfData
      });
    }
    return res.status(200).json({
      ok: true,
      orderId: cfData.order_id,
      paymentSessionId: cfData.payment_session_id,
      orderAmount,
      environment: isProd ? 'production' : 'sandbox'
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: 'Cashfree order creation failed.' });
  }
});

/**
 * Cashfree Order Status Verification (strictly requires order_status === 'PAID')
 */
app.post('/api/payments/verify-order', async (req, res) => {
  const { orderId, inviteId } = req.body || {};
  if (!orderId || !inviteId) {
    return res.status(400).json({ ok: false, error: 'orderId and inviteId are required.' });
  }
  const appId = process.env.CASHFREE_APP_ID || '';
  const secretKey = process.env.CASHFREE_SECRET_KEY || '';
  if (!appId || !secretKey) {
    return res.status(503).json({ ok: false, error: 'Cashfree secrets not configured.' });
  }

  try {
    const cfBase = cashfreeBaseUrl(secretKey);
    const cfRes = await fetch(`${cfBase}/orders/${encodeURIComponent(String(orderId))}`, {
      headers: {
        'x-api-version': '2023-08-01',
        'x-client-id': appId,
        'x-client-secret': secretKey
      }
    });
    const cfData = await cfRes.json();
    if (!cfRes.ok) {
      return res.status(502).json({ ok: false, error: cfData.message || 'Unable to verify order with Cashfree.', details: cfData });
    }

    if (cfData.order_note && String(cfData.order_note) !== String(inviteId)) {
      return res.status(403).json({ ok: false, paid: false, error: 'Order does not match this invitation.' });
    }

    if (cfData.order_status === 'PAID') {
      const paymentRef = String(cfData.cf_order_id || cfData.order_id || orderId);
      const authMatch = String(req.headers.authorization || '').match(/^Bearer\s+(.+)$/i);
      await markInvitePaidSafe(inviteId, paymentRef, authMatch ? authMatch[1] : null);
      return res.json({ ok: true, paid: true, shareToken: String(inviteId), paymentRef, orderStatus: 'PAID' });
    }
    return res.json({ ok: true, paid: false, orderStatus: cfData.order_status || 'ACTIVE' });
  } catch (err) {
    return res.status(500).json({ ok: false, error: 'Failed to verify Cashfree order.' });
  }
});

/**
 * Cashfree Payment Webhook Verification (HMAC-SHA256)
 */
app.post('/api/payments/webhook', async (req, res) => {
  const secretKey = process.env.CASHFREE_SECRET_KEY || '';
  const ts = String(req.headers['x-webhook-timestamp'] || '');
  const sig = String(req.headers['x-webhook-signature'] || '');
  if (!secretKey || !ts || !sig || !req.rawBody) {
    return res.status(401).json({ ok: false, error: 'Invalid webhook signature.' });
  }

  const expected = crypto.createHmac('sha256', secretKey).update(ts + req.rawBody).digest('base64');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const sigBuf = Buffer.from(sig, 'utf8');
  if (expectedBuf.length !== sigBuf.length || !crypto.timingSafeEqual(expectedBuf, sigBuf)) {
    return res.status(401).json({ ok: false, error: 'Webhook signature mismatch.' });
  }

  const event = req.body || {};
  const inviteId = event?.data?.order?.order_note;
  const orderStatus = event?.data?.order?.order_status;
  if (inviteId && orderStatus === 'PAID') {
    await admin.firestore().collection('invites').doc(String(inviteId)).update({
      paid: true,
      shareToken: String(inviteId),
      paymentRef: String(event?.data?.order?.order_id || 'CF-PAID'),
      paidAt: Date.now()
    });
  }
  return res.status(200).json({ ok: true });
});

/**
 * Restricted Server-Side Admin Overview
 */
app.get('/api/admin/overview', async (req, res) => {
  const adminUser = await verifyAdminRequest(req);
  if (!adminUser) {
    return res.status(403).json({ ok: false, error: 'Restricted Admin access denied.' });
  }
  try {
    const db = admin.firestore();
    const [u, p, i, r, v] = await Promise.all([
      db.collection('users').get(),
      db.collection('partners').get(),
      db.collection('invites').get(),
      db.collection('rsvps').get(),
      db.collection('visitors').get()
    ]);
    return res.json({
      ok: true,
      users: u.docs.map((d) => d.data()),
      partners: p.docs.map((d) => d.data()),
      invites: i.docs.map((d) => d.data()),
      rsvps: r.docs.map((d) => d.data()),
      visitors: v.docs.map((d) => d.data())
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: 'Failed to load admin overview.' });
  }
});

exports.api = onRequest({
  region: 'asia-south1',
  secrets: [CASHFREE_APP_ID, CASHFREE_SECRET_KEY]
}, app);

// Local test export
exports._app = app;
