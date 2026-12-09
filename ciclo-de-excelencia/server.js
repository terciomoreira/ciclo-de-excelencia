const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const WEBHOOK_SECRET = process.env.CREARIS_WEBHOOK_SECRET || '';
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'sales.json');

fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify({ events: [] }, null, 2), 'utf8');
}

app.use(cors());
app.use(express.json());

function readDb() {
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed.events) ? parsed : { events: [] };
  } catch {
    return { events: [] };
  }
}

function writeDb(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
}

function normalizePhone(val) {
  return String(val || '').replace(/\D+/g, '');
}

app.get('/health', (req, res) => {
  res.json({ ok: true, service: 'crearis-vio-webhook' });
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

  const pointsEarned = salesCount * 5;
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
    receivedAt: new Date().toISOString()
  };

  db.events.unshift(event);
  writeDb(db);

  return res.status(201).json({
    ok: true,
    event
  });
});

app.get('/api/webhooks/crearis-vio-sale/events', (req, res) => {
  const since = String(req.query.since || '').trim();
  const db = readDb();
  const events = since
    ? db.events.filter((e) => e.receivedAt > since)
    : db.events;

  res.json({
    ok: true,
    count: events.length,
    events
  });
});

app.listen(PORT, () => {
  console.log(`Webhook Crearis listening on port ${PORT}`);
});
