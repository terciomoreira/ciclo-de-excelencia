const STORAGE_KEYS = {
  USERS: 'ce_users_v1',
  ROOMS: 'ce_rooms_v1',
  VIDEOS: 'ce_videos_v1',
  CHAT: 'ce_chat_v1',
  COMMISSIONS: 'ce_commissions_v1'
};

const VIO_WHATSAPP_NUMBER = '17543244066';
const VIO_WHATSAPP_DISPLAY = '+1 (754) 324-4066';
const VIO_BASE_URL = 'https://vio.creariscoretech.com';
const STRIPE_PAYMENT_LINK = 'https://buy.stripe.com/8x24gz3J6cA384d9461Nu03';
const INITIAL_ROOM_ID = 'sala-treinamento';
const ALL_ROOM_IDS = [
  'sala-treinamento',
  'sala-negocios',
  'sala-lideranca',
  'sala-conexoes',
  'sala-mastermind'
];

function normalizeIban(iban) {
  return (iban || '').replace(/\s+/g, '').toUpperCase();
}

function generateAffiliateCode(email) {
  const clean = (email || 'membro').trim().toLowerCase();
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = ((hash << 5) - hash) + clean.charCodeAt(i);
    hash |= 0;
  }
  const hex = Math.abs(hash).toString(16).toUpperCase().padStart(8, '0').slice(0, 8);
  return 'VIO10-' + hex;
}

function getAffiliateLinkForUser(user) {
  const code = (user && user.affiliateCode) || generateAffiliateCode(user && user.email);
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

function registerMemberWithIban({ name, email, password, iban }) {
  const cleanName = (name || '').trim();
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPassword = (password || '').trim();
  const cleanIban = normalizeIban(iban);

  if (!cleanName || !cleanEmail || !cleanPassword) {
    return { ok: false, error: 'Preencha nome, e-mail e senha.' };
  }

  const users = getAllUsers();
  if (users.some(u => (u.email || '').toLowerCase() === cleanEmail)) {
    return { ok: false, error: 'Este e-mail já está cadastrado.' };
  }

  const newUser = {
    id: 'usr-' + Date.now(),
    name: cleanName,
    email: cleanEmail,
    password: cleanPassword,
    role: 'MEMBER',
    iban: cleanIban,
    affiliateCode: generateAffiliateCode(cleanEmail),
    subscriptionStatus: 'ATIVA',
    monthlyPriceEur: 30,
    rooms: [INITIAL_ROOM_ID]
  };

  users.push(newUser);
  saveAllUsers(users);
  return { ok: true, user: newUser };
}

function registerAdminUser({ name, email, password, iban, rooms }) {
  const cleanName = (name || '').trim();
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPassword = (password || '').trim();
  const cleanIban = normalizeIban(iban);

  if (!cleanName || !cleanEmail || !cleanPassword) {
    return { ok: false, error: 'Preencha nome, e-mail e senha.' };
  }

  const users = getAllUsers();
  if (users.some(u => (u.email || '').toLowerCase() === cleanEmail)) {
    return { ok: false, error: 'Este e-mail já está cadastrado.' };
  }

  const adminUser = {
    id: 'adm-' + Date.now(),
    name: cleanName,
    email: cleanEmail,
    password: cleanPassword,
    role: 'ADMIN',
    iban: cleanIban,
    affiliateCode: generateAffiliateCode(cleanEmail),
    subscriptionStatus: 'ATIVA',
    monthlyPriceEur: 30,
    rooms: Array.isArray(rooms) && rooms.length ? rooms : ALL_ROOM_IDS
  };

  users.push(adminUser);
  saveAllUsers(users);
  return { ok: true, user: adminUser };
}

function updateUserIban(userId, iban) {
  const cleanIban = normalizeIban(iban);
  const users = getAllUsers();
  const updated = users.map(u => {
    if (u.id === userId) {
      return {
        ...u,
        iban: cleanIban,
        affiliateCode: u.affiliateCode || generateAffiliateCode(u.email)
      };
    }
    return u;
  });
  saveAllUsers(updated);
  return updated.find(u => u.id === userId) || null;
}
