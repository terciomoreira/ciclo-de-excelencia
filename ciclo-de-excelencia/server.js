const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const WEBHOOK_SECRET = process.env.CREARIS_WEBHOOK_SECRET || '';
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'sales.json');

const POINTS_PER_SALE = 2;
const MAX_POINTS_MONTHS = 6;

fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify({ events: [], redemptions: [] }, null, 2), 'utf8');
}

app.use(cors());
app.use(express.json());

function addMonthsIso(isoDateStr, months) {
  const date = new Date(isoDateStr);
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  const expiredAt = new Date(safeDate.getTime());
  expiredAt.setMonth(expiredAt.getMonth() + months);
  return expiredAt.toISOString();
}

function readDb() {
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      events: Array.isArray(parsed.events) ? parsed.events : [],
      redemptions: Array.isArray(parsed.redemptions) ? parsed.redemptions : []
    };
  } catch {
    return { events: [], redemptions: [] };
  }
}

function writeDb(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
}

function normalizePhone(val) {
  return String(val || '').replace(/\D+/g, '');
}

function isEventActive(ev, nowMs = Date.now()) {
  const receivedMs = new Date(ev.receivedAt || 0).getTime();
  const expiresMs = ev.expiresAt
    ? new Date(ev.expiresAt).getTime()
    : new Date(addMonthsIso(ev.receivedAt || new Date().toISOString(), MAX_POINTS_MONTHS)).getTime();
  return !Number.isNaN(receivedMs) && !Number.isNaN(expiresMs) && nowMs <= expiresMs;
}

function getActiveBalanceForRef(db, ref, nowMs = Date.now()) {
  const target = String(ref || '').trim().toLowerCase();
  const targetDigits = normalizePhone(ref);

  const matchesRef = (itemRef, itemDigits) => {
    const r = String(itemRef || '').trim().toLowerCase();
    if (target && r === target) return true;
    if (targetDigits && (itemDigits === targetDigits || normalizePhone(r) === targetDigits)) return true;
    return false;
  };

  let earnedActive = 0;
  for (const ev of db.events) {
    if (matchesRef(ev.ref, ev.phoneDigits) && isEventActive(ev, nowMs)) {
      const pts = Number(ev.pointsEarned ?? ((ev.salesCount || 1) * POINTS_PER_SALE)) || 0;
      earnedActive += pts;
    }
  }

  let redeemedTotal = 0;
  for (const red of db.redemptions) {
    if (matchesRef(red.ref, red.phoneDigits)) {
      redeemedTotal += Number(red.pointsUsed || 0) || 0;
    }
  }

  return Math.max(0, earnedActive - redeemedTotal);
}

app.get('/health', (req, res) => {
  res.json({
    ok: true,
    service: 'crearis-vio-webhook',
    pointsPerSale: POINTS_PER_SALE,
    maxValidityMonths: MAX_POINTS_MONTHS
  });
});

app.post('/api/webhooks/crearis-vio-sale', (req, res) => {
  if (WEBHOOK_SECRET) {
    const incomingSecret = req.headers['x-webhook-secret'] || req.query.secret || '';
    if (incomingSecret !== WEBHOOK_SECRET) {
      return res.status(401).json({ ok: false, error: 'Assinatura do webhook inválida.' });
    }
  }

  const body = req.body || {};
  const saleId = String(body.saleId || body.orderId || body.transaction_id || '').trim();
  const ref = String(body.ref || body.affiliateId || body.whatsappId || body.memberId || '').trim();
  const salesCount = Math.max(1, parseInt(body.salesCount || '1', 10) || 1);
  const source = String(body.source || 'vio.creariscoretech.com').trim();
  const note = String(body.note || `Venda Vio (${saleId})`).trim();

  if (!saleId || !ref) {
    return res.status(400).json({
      ok: false,
      error: 'Os campos "saleId" e "ref" são obrigatórios.'
    });
  }

  const db = readDb();
  const alreadyExists = db.events.some((e) => e.saleId === saleId);
  if (alreadyExists) {
    return res.status(200).json({
      ok: true,
      duplicate: true,
      message: `Venda ${saleId} já registada anteriormente.`
    });
  }

  const receivedAt = new Date().toISOString();
  const expiresAt = addMonthsIso(receivedAt, MAX_POINTS_MONTHS);
  const pointsEarned = salesCount * POINTS_PER_SALE;

  const event = {
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    saleId,
    ref,
    phoneDigits: normalizePhone(ref),
    salesCount,
    pointsEarned,
    euroValue: pointsEarned,
    source,
    note,
    receivedAt,
    expiresAt
  };

  db.events.unshift(event);
  writeDb(db);

  const availablePoints = getActiveBalanceForRef(db, ref);

  return res.status(201).json({
    ok: true,
    event,
    availablePoints
  });
});

app.get('/api/webhooks/crearis-vio-sale/events', (req, res) => {
  const since = String(req.query.since || '').trim();
  const nowMs = Date.now();
  const db = readDb();
  const events = (since
    ? db.events.filter((e) => e.receivedAt > since)
    : db.events
  ).map((ev) => ({
    ...ev,
    expiresAt: ev.expiresAt || addMonthsIso(ev.receivedAt, MAX_POINTS_MONTHS),
    expired: !isEventActive(ev, nowMs)
  }));

  res.json({
    ok: true,
    count: events.length,
    events
  });
});

// Consulta saldo válido (até 6 meses) para crédito em produtos e mentorias
app.get('/api/points/balance', (req, res) => {
  const ref = String(req.query.ref || '').trim();
  if (!ref) {
    return res.status(400).json({ ok: false, error: 'Informe "ref".' });
  }
  const db = readDb();
  const availablePoints = getActiveBalanceForRef(db, ref);
  return res.json({
    ok: true,
    ref,
    availablePoints,
    creditValue: availablePoints,
    maxValidityMonths: MAX_POINTS_MONTHS
  });
});

// Resgate/crédito de pontos na compra de produtos ou mentorias da plataforma
app.post('/api/points/redeem', (req, res) => {
  const body = req.body || {};
  const ref = String(body.ref || '').trim();
  const pointsUsed = Math.max(1, parseInt(body.pointsUsed || body.points || '0', 10) || 0);
  const targetType = String(body.targetType || body.category || 'produto_ou_mentoria').trim(); // ex: 'produto' | 'mentoria'
  const orderRef = String(body.orderRef || body.itemName || '').trim();

  if (!ref || !pointsUsed) {
    return res.status(400).json({
      ok: false,
      error: 'Os campos "ref" e "pointsUsed" são obrigatórios.'
    });
  }

  const db = readDb();
  const availablePoints = getActiveBalanceForRef(db, ref);
  if (pointsUsed > availablePoints) {
    return res.status(400).json({
      ok: false,
      error: `Saldo insuficiente. Disponível: ${availablePoints} pontos.`
    });
  }

  const redemption = {
    id: `red-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ref,
    phoneDigits: normalizePhone(ref),
    pointsUsed,
    creditApplied: pointsUsed,
    targetType,
    orderRef,
    redeemedAt: new Date().toISOString()
  };

  db.redemptions.unshift(redemption);
  writeDb(db);

  return res.status(201).json({
    ok: true,
    redemption,
    remainingPoints: availablePoints - pointsUsed
  });
});

app.listen(PORT, () => {
  console.log(`Webhook Crearis listening on port ${PORT}`);
});
