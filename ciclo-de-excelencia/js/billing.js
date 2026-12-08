const MONTHLY_PRICE_EUR = 30;
const POINTS_PER_SALE = 5;
const EURO_PER_POINT = 1;
const OVERDUE_LIMIT_DAYS = 60;

function isOverdueMoreThanTwoMonths(user) {
  if (!user || user.role === 'ADMIN' || user.role === 'admin') return false;
  if (user.paymentBlocked === true || user.subscriptionStatus === 'BLOQUEADA_2M') return true;
  const refDate = user.lastPaidAt || user.paidUntil;
  if (!refDate) return false;
  const ts = Date.parse(refDate);
  if (Number.isNaN(ts)) return false;
  const days = (Date.now() - ts) / (1000 * 60 * 60 * 24);
  return days > OVERDUE_LIMIT_DAYS;
}

function activateUserSubscription(userId) {
  const users = getAllUsers();
  const nowIso = new Date().toISOString();
  const updated = users.map(u => {
    if (u.id === userId) {
      const rooms = Array.isArray(u.rooms) && u.rooms.length ? [...u.rooms] : [INITIAL_ROOM_ID];
      if (!rooms.includes(INITIAL_ROOM_ID)) rooms.unshift(INITIAL_ROOM_ID);
      return {
        ...u,
        subscriptionStatus: 'ATIVA',
        paymentBlocked: false,
        lastPaidAt: nowIso,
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
  if (user.role === 'ADMIN' || user.role === 'admin') return true;
  if (isOverdueMoreThanTwoMonths(user)) return false;
  return user.subscriptionStatus === 'ATIVA';
}

function getPointsSalesLedger() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.POINTS_SALES);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {}
  return [];
}

function recordSalePoints({ userId, salesCount = 1, orderId }) {
  const count = Math.max(1, parseInt(salesCount, 10) || 1);
  const pointsEarned = count * POINTS_PER_SALE;
  const euroEquivalent = pointsEarned * EURO_PER_POINT;

  const users = getAllUsers();
  let owner = null;
  const nextUsers = users.map(u => {
    if (u.id === userId) {
      owner = { ...u, points: (Number(u.points) || 0) + pointsEarned };
      return owner;
    }
    return u;
  });
  saveAllUsers(nextUsers);

  const entry = {
    id: orderId || ('PTS-' + Date.now()),
    userId,
    memberEmail: owner ? owner.email : '',
    salesCount: count,
    pointsEarned,
    euroEquivalent,
    createdAt: new Date().toISOString()
  };

  const ledger = getPointsSalesLedger();
  ledger.unshift(entry);
  localStorage.setItem(STORAGE_KEYS.POINTS_SALES, JSON.stringify(ledger));
  return entry;
}