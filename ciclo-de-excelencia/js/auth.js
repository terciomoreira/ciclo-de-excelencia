const STORAGE_KEYS = {
  USERS: 'ce_users_v2',
  ROOMS: 'ce_rooms_v2',
  VIDEOS: 'ce_videos_v2',
  LIVE: 'ce_live_v2',
  CHAT: 'ce_chat_v2',
  POINTS_SALES: 'ce_points_sales_v2',
  UNFINISHED_ATTEMPTS: 'ce_unfinished_attempts_v2',
  COPY_INCIDENTS: 'ce_copy_incidents_v2'
};

const VIO_WHATSAPP_NUMBER = '17543244066';
const VIO_WHATSAPP_DISPLAY = '+1 (754) 324-4066';
const VIO_BASE_URL = 'https://vio.creariscoretech.com';
const STRIPE_PAYMENT_LINK = 'https://buy.stripe.com/8x24gz3J6cA384d9461Nu03';
const INITIAL_ROOM_ID = 'sala-treinamento';
const POINTS_PER_SALE = 5;
const EURO_PER_POINT = 1;
const MAX_UNPAID_DAYS = 60;
const ALL_ROOM_IDS = [
  'sala-treinamento',
  'sala-negocios',
  'sala-lideranca',
  'sala-conexoes',
  'sala-mastermind'
];

function generatePointsCode(email) {
  const clean = (email || 'membro').trim().toLowerCase();
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = ((hash << 5) - hash) + clean.charCodeAt(i);
    hash |= 0;
  }
  const hex = Math.abs(hash).toString(16).toUpperCase().padStart(8, '0').slice(0, 8);
  return 'CE5PT-' + hex;
}

function getPointsLinkForUser(user) {
  const code = (user && user.pointsCode) || generatePointsCode(user && user.email);
  return `${VIO_BASE_URL}/?ref=${encodeURIComponent(code)}#precos`;
}

function buildStripeCheckoutUrl(userOrEmail = '') {
  const email = typeof userOrEmail === 'string'
    ? userOrEmail.trim().toLowerCase()
    : ((userOrEmail && userOrEmail.email) || '').trim().toLowerCase();
  return email
    ? `${STRIPE_PAYMENT_LINK}?prefilled_email=${encodeURIComponent(email)}`
    : STRIPE_PAYMENT_LINK;
}

function recordUnfinishedAttempt({ eventType, name, email, phone, reason }) {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.UNFINISHED_ATTEMPTS);
    const list = raw ? JSON.parse(raw) : [];
    const cleanEmail = (email || '').trim().toLowerCase();
    list.unshift({
      id: 'lead-' + Date.now(),
      eventType: eventType || 'NAO_EFETIVADO',
      name: (name || (cleanEmail ? cleanEmail.split('@')[0] : 'Visitante')).trim(),
      email: cleanEmail,
      phone: (phone || '').replace(/\D+/g, ''),
      reason: reason || 'Tentativa não concluída',
      createdAt: new Date().toLocaleString('pt-PT')
    });
    localStorage.setItem(STORAGE_KEYS.UNFINISHED_ATTEMPTS, JSON.stringify(list));
  } catch (e) {}
}

function getUnfinishedAttempts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.UNFINISHED_ATTEMPTS);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

const DEFAULT_USERS = [];

function getAllUsers() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USERS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {}
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(DEFAULT_USERS));
  return [];
}

function saveAllUsers(users) {
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(Array.isArray(users) ? users : []));
}

function registerMember({ name, email, phone, password }) {
  const cleanName = (name || '').trim();
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPhone = (phone || '').trim();
  const cleanPassword = (password || '').trim();

  if (!cleanName || !cleanEmail || !cleanPassword) {
    recordUnfinishedAttempt({
      eventType: 'CADASTRO_NAO_EFETIVADO',
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      reason: 'Campos obrigatórios incompletos'
    });
    return { ok: false, error: 'Preencha nome, e-mail e senha.' };
  }

  const users = getAllUsers();
  if (users.some(u => (u.email || '').toLowerCase() === cleanEmail)) {
    recordUnfinishedAttempt({
      eventType: 'CADASTRO_NAO_EFETIVADO',
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      reason: 'E-mail já cadastrado'
    });
    return { ok: false, error: 'Este e-mail já está cadastrado.' };
  }

  const nowIso = new Date().toISOString();
  const newUser = {
    id: 'usr-' + Date.now(),
    name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    password: cleanPassword,
    role: 'MEMBER',
    points: 0,
    pointsCode: generatePointsCode(cleanEmail),
    subscriptionStatus: 'ATIVA',
    lastPaidAt: nowIso,
    paymentBlocked: false,
    monthlyPriceEur: 30,
    rooms: [INITIAL_ROOM_ID]
  };

  users.push(newUser);
  saveAllUsers(users);
  return { ok: true, user: newUser };
}

function registerAdminUser({ name, email, phone, password, rooms }) {
  const cleanName = (name || '').trim();
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPhone = (phone || '').trim();
  const cleanPassword = (password || '').trim();

  if (!cleanName || !cleanEmail || !cleanPassword) {
    recordUnfinishedAttempt({
      eventType: 'CADASTRO_NAO_EFETIVADO',
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      reason: 'Campos obrigatórios incompletos no cadastro ADM'
    });
    return { ok: false, error: 'Preencha nome, e-mail e senha.' };
  }

  const users = getAllUsers();
  if (users.some(u => (u.email || '').toLowerCase() === cleanEmail)) {
    return { ok: false, error: 'Este e-mail já está cadastrado.' };
  }

  const nowIso = new Date().toISOString();
  const adminUser = {
    id: 'adm-' + Date.now(),
    name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    password: cleanPassword,
    role: 'ADMIN',
    points: 0,
    pointsCode: generatePointsCode(cleanEmail),
    subscriptionStatus: 'ATIVA',
    lastPaidAt: nowIso,
    paymentBlocked: false,
    monthlyPriceEur: 30,
    rooms: Array.isArray(rooms) && rooms.length ? rooms : ALL_ROOM_IDS
  };

  users.push(adminUser);
  saveAllUsers(users);
  return { ok: true, user: adminUser };
}
