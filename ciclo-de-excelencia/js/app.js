let activePortalTab = 'rooms';
let activeChatChannel = 'sala-negocios';

function showToast(msg) {
  const existing = document.querySelector('.feedback-toast');
  if (existing) existing.remove();

  const el = document.createElement('div');
  el.className = 'feedback-toast';
  el.textContent = msg;
  document.body.appendChild(el);

  setTimeout(() => el.remove(), 3200);
}

function populateRoomSelects() {
  const rooms = getRooms();
  const regSelect = document.getElementById('reg-room');
  const chatSelect = document.getElementById('chat-channel-select');

  if (regSelect) {
    regSelect.innerHTML = rooms
      .map((r) => `<option value="${r.id}">${r.title}</option>`)
      .join('');
  }

  if (chatSelect) {
    if (!rooms.some((r) => r.id === activeChatChannel) && rooms.length) {
      activeChatChannel = rooms[0].id;
    }
    chatSelect.innerHTML = rooms
      .map(
        (r) =>
          `<option value="${r.id}" ${r.id === activeChatChannel ? 'selected' : ''}>${r.title}</option>`
      )
      .join('');
  }
}

function renderLandingRoomsPreview() {
  const container = document.getElementById('landing-rooms-grid');
  if (!container) return;
  const rooms = getRooms();

  container.innerHTML = rooms
    .map(
      (room) => `
      <div class="card">
        <span class="tag tag-sala">${room.category}</span>
        <h3>${room.title}</h3>
        <p style="color:var(--texto-suave);font-size:0.92rem;margin-bottom:0.8rem;">${room.description}</p>
        <p style="font-size:0.82rem;font-weight:600;color:var(--bordo);">${room.schedule}</p>
      </div>
    `
    )
    .join('');
}

function renderAuthView(defaultTab = 'login') {
  document.getElementById('landing-view').classList.add('hidden');
  document.getElementById('portal-view').classList.add('hidden');
  document.getElementById('auth-view').classList.remove('hidden');

  const emailInput = document.getElementById('login-email');
  const passInput = document.getElementById('login-password');
  if (emailInput && defaultTab === 'login') emailInput.value = '';
  if (passInput) passInput.value = '';

  populateRoomSelects();
  switchAuthTab(defaultTab);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function switchAuthTab(tab) {
  const loginForm = document.getElementById('login-form-box');
  const regForm = document.getElementById('register-form-box');
  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');

  if (tab === 'register') {
    loginForm.classList.add('hidden');
    regForm.classList.remove('hidden');
    tabLogin.classList.remove('active');
    tabRegister.classList.add('active');
  } else {
    regForm.classList.add('hidden');
    loginForm.classList.remove('hidden');
    tabRegister.classList.remove('active');
    tabLogin.classList.add('active');
  }
}

function renderLandingView() {
  document.getElementById('auth-view').classList.add('hidden');
  document.getElementById('portal-view').classList.add('hidden');
  document.getElementById('landing-view').classList.remove('hidden');
  renderLandingRoomsPreview();
  updateHeaderAuthButtons();
}

function renderPortalView() {
  const user = getSessionUser();
  if (!user) {
    renderLandingView();
    return;
  }

  document.getElementById('landing-view').classList.add('hidden');
  document.getElementById('auth-view').classList.add('hidden');
  document.getElementById('portal-view').classList.remove('hidden');
  updateHeaderAuthButtons();

  const rooms = getRooms();
  const videos = getVideos();
  const allUsers = getAllUsers();
  const monthlyPrice = user.monthlyPriceEur || 30;

  document.getElementById('portal-user-name').textContent = `Bem-vinda, ${user.name}`;
  document.getElementById('portal-user-meta').textContent =
    `Perfil: ${user.role === 'ADMIN' ? 'Administradora (ADM)' : 'Membro'} • Assinatura: ${monthlyPrice} €/mês (${user.subscriptionStatus})`;

  const subBanner = document.getElementById('subscription-guard-box');
  if (!hasActiveSubscription(user)) {
    subBanner.classList.remove('hidden');
  } else {
    subBanner.classList.add('hidden');
  }

  const adminTabBtn = document.getElementById('nav-tab-admin');
  if (user.role === 'ADMIN') {
    adminTabBtn.classList.remove('hidden');
  } else {
    adminTabBtn.classList.add('hidden');
    if (activePortalTab === 'admin') activePortalTab = 'rooms';
  }

  document.getElementById('stats-row').innerHTML = `
    <div class="stat-card">
      <div>As Minhas Salas</div>
      <div class="num">${Array.isArray(user.rooms) ? user.rooms.length : 0}</div>
    </div>
    <div class="stat-card">
      <div>Salas Disponíveis</div>
      <div class="num">${rooms.length}</div>
    </div>
    <div class="stat-card">
      <div>Vídeos de Treinamento</div>
      <div class="num">${videos.length}</div>
    </div>
    <div class="stat-card">
      <div>Usuárias Registadas</div>
      <div class="num">${allUsers.length}</div>
    </div>
  `;

  document.querySelectorAll('.pill-nav').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === activePortalTab);
  });

  ['rooms', 'videos', 'chat', 'admin'].forEach((tab) => {
    document.getElementById(`panel-${tab}`).classList.toggle('hidden', activePortalTab !== tab);
  });

  if (activePortalTab === 'rooms') renderMemberRooms(user);
  if (activePortalTab === 'videos') renderVideosSection();
  if (activePortalTab === 'chat') renderChatSection(user);
  if (activePortalTab === 'admin' && user.role === 'ADMIN') renderAdminSection();
}

function renderMemberRooms(user) {
  const container = document.getElementById('member-rooms-list');
  const rooms = getRooms();

  container.innerHTML = rooms
    .map((room) => {
      const joined = canUserAccessRoom(user, room.id) && (Array.isArray(user.rooms) && user.rooms.includes(room.id));
      return `
        <div class="card">
          <span class="tag tag-sala">${room.category}</span>
          <h3>${room.title}</h3>
          <p style="font-size:0.9rem;color:var(--texto-suave);margin-bottom:0.6rem;">${room.description}</p>
          <p style="font-size:0.82rem;font-weight:600;margin-bottom:1rem;">${room.schedule}</p>
          <button
            type="button"
            class="btn btn-sm ${joined ? 'btn-bordo' : 'btn-dourado'}"
            data-join-room="${room.id}"
          >
            ${joined ? 'A Participar (Sair da Sala)' : 'Entrar na Sala'}
          </button>
        </div>
      `;
    })
    .join('');

  container.querySelectorAll('[data-join-room]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const roomId = btn.getAttribute('data-join-room');
      toggleUserRoomMembership(user.id, roomId);
      showToast('Participação na sala atualizada!');
      renderPortalView();
    });
  });
}

function renderVideosSection() {
  const container = document.getElementById('videos-list');
  const videos = getVideos();

  container.innerHTML = videos
    .map(
      (vid) => `
      <div class="card">
        <span class="tag tag-sala">${vid.module}</span>
        <h3>${vid.title}</h3>
        <div class="video-frame">${buildEmbedPlayerHtml(vid.directUrl)}</div>
        <p style="font-size:0.88rem;color:var(--texto-suave);margin-bottom:0.6rem;">${vid.notes || ''}</p>
        <p style="font-size:0.78rem;word-break:break-all;">
          <strong>Link direto:</strong> <a href="${vid.directUrl}" target="_blank" rel="noopener noreferrer">${vid.directUrl}</a>
        </p>
      </div>
    `
    )
    .join('');
}

function renderChatSection(user) {
  populateRoomSelects();
  const messagesEl = document.getElementById('chat-messages');
  const msgs = getChatMessages(activeChatChannel);

  if (!msgs.length) {
    messagesEl.innerHTML = `<p style="color:var(--texto-suave);font-size:0.9rem;">Ainda não há mensagens neste canal. Seja a primeira a escrever!</p>`;
    return;
  }

  messagesEl.innerHTML = msgs
    .map(
      (m) => `
      <div class="chat-msg">
        <div class="chat-msg-header">
          <strong>${m.author} ${m.role === 'ADMIN' ? '• ADM' : ''}</strong>
          <span>${m.time}</span>
        </div>
        <p style="font-size:0.92rem;">${m.text}</p>
      </div>
    `
    )
    .join('');

  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function renderAdminSection() {
  const tableContainer = document.getElementById('admin-users-table-wrap');
  renderAdminUsersTable(tableContainer, () => {
    showToast('Configurações de usuária atualizadas no painel ADM.');
    renderPortalView();
  });
}

function updateHeaderAuthButtons() {
  const user = getSessionUser();
  const guestActions = document.getElementById('guest-header-actions');
  const authActions = document.getElementById('auth-header-actions');
  const badge = document.getElementById('header-user-badge');

  if (user) {
    guestActions.classList.add('hidden');
    authActions.classList.remove('hidden');
    badge.textContent = `${user.name} (${user.role === 'ADMIN' ? 'ADM' : 'Membro'})`;
  } else {
    authActions.classList.add('hidden');
    guestActions.classList.remove('hidden');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initAuthStorage();
  initCommunityStorage();
  renderLandingRoomsPreview();
  updateHeaderAuthButtons();

  document.getElementById('btn-open-login').addEventListener('click', () => renderAuthView('login'));
  document.getElementById('btn-open-register').addEventListener('click', () => renderAuthView('register'));
  document.getElementById('hero-btn-register').addEventListener('click', () => renderAuthView('register'));
  document.getElementById('card-btn-register').addEventListener('click', () => renderAuthView('register'));

  document.getElementById('tab-login').addEventListener('click', () => switchAuthTab('login'));
  document.getElementById('tab-register').addEventListener('click', () => switchAuthTab('register'));

  document.getElementById('register-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const res = registerUser({
      name: document.getElementById('reg-name').value,
      email: document.getElementById('reg-email').value,
      password: document.getElementById('reg-password').value,
      initialRoomId: document.getElementById('reg-room').value,
      activateSubscription: document.getElementById('reg-pay-now').checked
    });

    if (!res.ok) {
      showToast(res.message);
      return;
    }

    showToast(res.message);
    document.getElementById('login-email').value = res.user.email;
    switchAuthTab('login');
  });

  document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const res = loginUser(
      document.getElementById('login-email').value,
      document.getElementById('login-password').value
    );
    showToast(res.message);
    if (res.ok) renderPortalView();
  });

  document.getElementById('btn-logout').addEventListener('click', () => {
    logoutUser();
    showToast('Sessão encerrada.');
    renderLandingView();
  });

  document.getElementById('btn-go-portal').addEventListener('click', () => renderPortalView());

  document.getElementById('btn-activate-sub').addEventListener('click', () => {
    const user = getSessionUser();
    if (!user) return;
    activateUserSubscription(user.id);
    showToast('Subscrição de 30 €/mês ativada!');
    renderPortalView();
  });

  document.querySelectorAll('.pill-nav').forEach((btn) => {
    btn.addEventListener('click', () => {
      activePortalTab = btn.dataset.tab;
      renderPortalView();
    });
  });

  document.getElementById('chat-channel-select').addEventListener('change', (e) => {
    activeChatChannel = e.target.value;
    const user = getSessionUser();
    if (user) renderChatSection(user);
  });

  document.getElementById('chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('chat-input');
    const user = getSessionUser();
    if (!user || !input.value.trim()) return;
    sendChatMessage({ channel: activeChatChannel, user, text: input.value });
    input.value = '';
    renderChatSection(user);
  });

  document.getElementById('adm-create-room-form').addEventListener('submit', (e) => {
    e.preventDefault();
    createRoom({
      title: document.getElementById('adm-room-title').value,
      category: document.getElementById('adm-room-category').value,
      schedule: document.getElementById('adm-room-schedule').value,
      description: document.getElementById('adm-room-desc').value
    });
    e.target.reset();
    showToast('Nova sala criada com sucesso!');
    renderPortalView();
  });

  document.getElementById('adm-add-video-form').addEventListener('submit', (e) => {
    e.preventDefault();
    addDirectVideo({
      title: document.getElementById('adm-vid-title').value,
      module: document.getElementById('adm-vid-module').value,
      directUrl: document.getElementById('adm-vid-url').value,
      notes: document.getElementById('adm-vid-notes').value
    });
    e.target.reset();
    showToast('Vídeo com link direto adicionado!');
    renderPortalView();
  });

  if (getSessionUser()) {
    renderPortalView();
  }
});

function canUserAccessRoom(user, roomId) {
  if (!user) return false;
  if (user.role === 'ADMIN') return true;
  if (roomId === 'sala-treinamento') return true;
  return Array.isArray(user.rooms) && user.rooms.includes(roomId);
}

function getVioWhatsAppLink(user) {
  const code = (user && user.affiliateCode) || 'VIO10';
  const shareUrl = 'https://vio.creariscoretech.com/#precos?ref=' + encodeURIComponent(code);
  const text = 'Olá! Acabei de ativar minha conta no Ciclo de Excelência + Vio. Meu link de 10%: ' + shareUrl;
  return 'https://wa.me/17543244066?text=' + encodeURIComponent(text);
}

function redirectToCicloPayment(email) {
  const baseUrl = 'https://buy.stripe.com/8x24gz3J6cA384d9461Nu03';
  const target = email ? baseUrl + '?prefilled_email=' + encodeURIComponent(email) : baseUrl;
  window.location.href = target;
}
