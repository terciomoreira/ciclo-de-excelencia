const MONTHLY_PRICE_EUR = 30;
const COMMISSION_RATE = 0.10;

function activateUserSubscription(userId) {
  const users = getAllUsers();
  const updated = users.map(u => {
    if (u.id === userId) {
      const rooms = Array.isArray(u.rooms) && u.rooms.length ? [...u.rooms] : [INITIAL_ROOM_ID];
      if (!rooms.includes(INITIAL_ROOM_ID)) rooms.unshift(INITIAL_ROOM_ID);
      return {
        ...u,
        subscriptionStatus: 'ATIVA',
        monthlyPriceEur: MONTHLY_PRICE_EUR,
        rooms
      };
    }
    return u;
  });
  saveAllUsers(updated);
  return updated.find(u => u.id === userId) || null;
}

function hasActiveSubscription(user) {
  if (!user) return false;
  if (user.role === 'ADMIN') return true;
  return user.subscriptionStatus === 'ATIVA';
}

function getCommissionsLedger() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.COMMISSIONS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {}
  return [];
}

function recordVioCommissionSale({ affiliateCode, saleAmountEur, orderId }) {
  const code = (affiliateCode || '').trim().toUpperCase();
  const amount = Number(saleAmountEur) || 0;
  if (!code || amount <= 0) return null;

  const users = getAllUsers();
  const owner = users.find(u => (u.affiliateCode || '').toUpperCase() === code) || null;
  const commissionEur = Number((amount * COMMISSION_RATE).toFixed(2));
  const baseVio = typeof VIO_BASE_URL !== 'undefined' ? VIO_BASE_URL : 'https://vio.creariscoretech.com';

  const entry = {
    id: orderId || ('SALE-' + Date.now()),
    affiliateCode: code,
    memberEmail: owner ? owner.email : '',
    iban: owner ? (owner.iban || '') : '',
    saleUrl: `${baseVio}/?ref=${encodeURIComponent(code)}#precos`,
    saleAmountEur: Number(amount.toFixed(2)),
    commissionEur,
    createdAt: new Date().toISOString()
  };

  const ledger = getCommissionsLedger();
  ledger.unshift(entry);
  localStorage.setItem(STORAGE_KEYS.COMMISSIONS, JSON.stringify(ledger));
  return entry;
}
