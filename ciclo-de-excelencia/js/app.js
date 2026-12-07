let activePortalTab = 'rooms';
let activeChatChannel = 'sala-treinamento';

function escapeAppHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"')
    .replace(/'/g, '');
}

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
  const rooms = typeof getRooms === 'function' ? getRooms() : [];
  const regSelect = document.getElementById('reg-room');
  const chatSelect = document.getElementById('chat-channel-select');

  if (regSelect) {
    regSelect.innerHTML = rooms
      .map((r) => `<option value="${escapeAppHtml(r.id)}">${escapeAppHtml(r.title)}</option>`)
      .join('');
  }

  if (chatSelect) {
    if (!rooms.some((r) => r.id === activeChatChannel) && rooms.length) {
      activeChatChannel = rooms[0].id;
    }
    chatSelect.innerHTML = rooms
      .map(
        (r) =>
          `<option value="${escapeAppHtml(r.id)}" ${r.id === activeChatChannel ? 'selected' : ''}>${escapeAppHtml(r.title)}</option>`
      )
      .join('');
  }
}

function renderLandingRoomsPreview() {
  const container = document.getElementById('landing-rooms-grid');
  if (!container) return;
  const rooms = typeof getRooms === 'function' ? getRooms() : [];

  container.innerHTML = rooms
    .map(
      (room) => `
      <div class="card">
        <span class="tag tag-sala">${escapeAppHtml(room.category)}</span>
        <h3>${escapeAppHtml(room.title)}</h3>
        <p style="color:var(--texto-suave);font-size:0.92rem;margin-bottom:0.8rem;">${escapeAppHtml(room.description)}</p>
        <p style="font-size:0.82rem;font-weight:600;color:var(--bordo);">${escapeAppHtml(room.schedule)}</p>
      </div>
    `
    )
    .join('');
}

function renderAuthView(defaultTab = 'login') {
  const landingEl = document.getElementById('landing-view');
  const portalEl = document.getElementById('portal-view');
  const authEl = document.getElementById('auth-view');

  if (landingEl) landingEl.classList.add('hidden');
  if (portalEl) portalEl.classList.add('hidden');
  if (authEl) authEl.classList.remove('hidden');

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

  if (!loginForm || !regForm || !tabLogin || !tabRegister) return;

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
  const authEl = document.getElementById('auth-view');
  const portalEl = document.getElementById('portal-view');
  const landingEl = document.getElementById('landing-view');

  if (authEl) authEl.classList.add('hidden');
  if (portalEl) portalEl.classList.add('hidden');
  if (landingEl) landingEl.classList.remove('hidden');

  renderLandingRoomsPreview();
  updateHeaderAuthButtons();
}

function renderPortalView() {
  const user = typeof getSessionUser === 'function' ? getSessionUser() : null;
  if (!user) {
    renderLandingView();
    return;
  }

  const landingEl = document.getElementById('landing-view');
  const authEl = document.getElementById('auth-view');
  const portalEl = document.getElementById('portal-view');

  if (landingEl) landingEl.classList.add('hidden');
  if (authEl) authEl.classList.add('hidden');
  if (portalEl) portalEl.classList.remove('hidden');

  updateHeaderAuthButtons();

  const rooms = typeof getRooms === 'function' ? getRooms() : [];
  const videos = typeof getVideos === 'function' ? getVideos() : [];
  const allUsers = typeof getAllUsers === 'function' ? getAllUsers() : [];
  const monthlyPrice = Number(user.monthlyPriceEur) || 30;

  const userNameEl = document.getElementById('portal-user-name');
  const userMetaEl = document.getElementById('portal-user-meta');
  if (userNameEl) userNameEl.textContent = `Bem-vinda, ${user.name}`;
  if (userMetaEl) {
    userMetaEl.textContent =
      `Perfil: ${user.role === 'ADMIN' ? 'Administradora (ADM)' : 'Membro'} • Assinatura: ${monthlyPrice} €/mês (${user.subscriptionStatus})`;
  }

  const subBanner = document.getElementById('subscription-guard-box');
  if (subBanner && typeof hasActiveSubscription === 'function') {
    subBanner.classList.toggle('hidden', hasActiveSubscription(user));
  }

  const adminTabBtn = document.getElementById('nav-tab-admin');
  if (adminTabBtn) {
    if (user.role === 'ADMIN') {
      adminTabBtn.classList.remove('hidden');
    } else {
      adminTabBtn.classList.add('hidden');
      if (activePortalTab === 'admin') activePortalTab = 'rooms';
    }
  }

  const statsRow = document.getElementById('stats-row');
  if (statsRow) {
    statsRow.innerHTML = `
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
  }

  document.querySelectorAll('.pill-nav').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === activePortalTab);
  });

  ['rooms', 'videos', 'chat', 'admin'].forEach((tab) => {
    const panel = document.getElementById(`panel-${tab}`);
    if (panel) panel.classList.toggle('hidden', activePortalTab !== tab);
  });

  if (activePortalTab === 'rooms') renderMemberRooms(user);
  if (activePortalTab === 'videos') renderVideosSection();
  if (activePortalTab === 'chat') renderChatSection(user);
  if (activePortalTab === 'admin' && user.role === 'ADMIN') renderAdminSection();
}

function renderMemberRooms(user) {
  const container = document.getElementById('member-rooms-list');
  if (!container) return;
  const rooms = typeof getRooms === 'function' ? getRooms() : [];

  container.innerHTML = rooms
    .map((room) => {
      const joined = canUserAccessRoom(user, room.id) && (Array.isArray(user.rooms) && user.rooms.includes(room.id));
      return `
        <div class="card">
          <span class="tag tag-sala">${escapeAppHtml(room.category)}</span>
          <h3>${escapeAppHtml(room.title)}</h3>
          <p style="font-size:0.9rem;color:var(--texto-suave);margin-bottom:0.6rem;">${escapeAppHtml(room.description)}</p>
          <p style="font-size:0.82rem;font-weight:600;margin-bottom:1rem;">${escapeAppHtml(room.schedule)}</p>
          <button
            type="button"
            class="btn btn-sm ${joined ? 'btn-bordo' : 'btn-dourado'}"
            data-join-room="${escapeAppHtml(room.id)}"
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
      if (typeof toggleUserRoomMembership === 'function') {
        toggleUserRoomMembership(user.id, roomId);
      }
      showToast('Participação na sala atualizada!');
      renderPortalView();
    });
  });
}

function renderVideosSection() {
  const container = document.getElementById('videos-list');
  if (!container) return;
  const videos = typeof getVideos === 'function' ? getVideos() : [];

  container.innerHTML = videos
    .map(
      (vid) => `
      <div class="card">
        <span class="tag tag-sala">${escapeAppHtml(vid.module)}</span>
        <h3>${escapeAppHtml(vid.title)}</h3>
        <div class="video-frame">${typeof buildEmbedPlayerHtml === 'function' ? buildEmbedPlayerHtml(vid.directUrl) : ''}</div>
        <p style="font-size:0.88rem;color:var(--texto-suave);margin-bottom:0.6rem;">${escapeAppHtml(vid.notes || '')}</p>
        <p style="font-size:0.78rem;word-break:break-all;">
          <strong>Link direto:</strong> <a href="${escapeAppHtml(vid.directUrl)}" target="_blank" rel="noopener noreferrer">${escapeAppHtml(vid.directUrl)}</a>
        </p>
      </div>
    `
    )
    .join('');
}

function renderChatSection(user) {
  populateRoomSelects();
  const messagesEl = document.getElementById('chat-messages');
  if (!messagesEl) return;
  const msgs = typeof getChatMessages === 'function' ? getChatMessages(activeChatChannel) : [];

  if (!msgs.length) {
    messagesEl.innerHTML = `<p style="color:var(--texto-suave);font-size:0.9rem;">Ainda não há mensagens neste canal. Seja a primeira a escrever!</p>`;
    return;
  }

  messagesEl.innerHTML = msgs
    .map(
      (m) => `
      <div class="chat-msg">
        <div class="chat-msg-header">
          <strong>${escapeAppHtml(m.author)} ${m.role === 'ADMIN' ? '• ADM' : ''}</strong>
          <span>${escapeAppHtml(m.time)}</span>
        </div>
        <p style="font-size:0.92rem;">${escapeAppHtml(m.text)}</p>
      </div>
    `
    )
    .join('');

  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function renderAdminSection() {
  const tableContainer = document.getElementById('admin-users-table-wrap');
  if (!tableContainer || typeof renderAdminUsersTable !== 'function') return;
  renderAdminUsersTable(tableContainer, () => {
    showToast('Configurações de usuária atualizadas no painel ADM.');
    renderPortalView();
  });
}

function updateHeaderAuthButtons() {
  const user = typeof getSessionUser === 'function' ? getSessionUser() : null;
  const guestActions = document.getElementById('guest-header-actions');
  const authActions = document.getElementById('auth-header-actions');
  const badge = document.getElementById('header-user-badge');

  if (!guestActions || !authActions) return;

  if (user) {
    guestActions.classList.add('hidden');
    authActions.classList.remove('hidden');
    if (badge) badge.textContent = `${user.name} (${user.role === 'ADMIN' ? 'ADM' : 'Membro'})`;
  } else {
    authActions.classList.add('hidden');
    guestActions.classList.remove('hidden');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (typeof initAuthStorage === 'function') initAuthStorage();
  if (typeof initCommunityStorage === 'function') initCommunityStorage();
  renderLandingRoomsPreview();
  updateHeaderAuthButtons();

  const onClick = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', fn);
  };

  onClick('btn-open-login', () => renderAuthView('login'));
  onClick('btn-open-register', () => renderAuthView('register'));
  onClick('hero-btn-register', () => renderAuthView('register'));
  onClick('card-btn-register', () => renderAuthView('register'));
  onClick('tab-login', () => switchAuthTab('login'));
  onClick('tab-register', () => switchAuthTab('register'));

  const registerForm = document.getElementById('register-form');
  if (registerForm) {
    registerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (typeof registerUser !== 'function') return;
      const res = registerUser({
        name: document.getElementById('reg-name')?.value,
        email: document.getElementById('reg-email')?.value,
        password: document.getElementById('reg-password')?.value,
        initialRoomId: document.getElementById('reg-room')?.value,
        activateSubscription: Boolean(document.getElementById('reg-pay-now')?.checked)
      });

      if (!res.ok) {
        showToast(res.message);
        return;
      }

      showToast(res.message);
      const loginEmailEl = document.getElementById('login-email');
      if (loginEmailEl) loginEmailEl.value = res.user.email;
      switchAuthTab('login');
    });
  }

  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (typeof loginUser !== 'function') return;
      const res = loginUser(
        document.getElementById('login-email')?.value,
        document.getElementById('login-password')?.value
      );
      showToast(res.message);
      if (res.ok) renderPortalView();
    });
  }

  onClick('btn-logout', () => {
    if (typeof logoutUser === 'function') logoutUser();
    showToast('Sessão encerrada.');
    renderLandingView();
  });

  onClick('btn-go-portal', () => renderPortalView());

  onClick('btn-activate-sub', () => {
    const user = typeof getSessionUser === 'function' ? getSessionUser() : null;
    if (!user || typeof activateUserSubscription !== 'function') return;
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

  const chatSelect = document.getElementById('chat-channel-select');
  if (chatSelect) {
    chatSelect.addEventListener('change', (e) => {
      activeChatChannel = e.target.value;
      const user = typeof getSessionUser === 'function' ? getSessionUser() : null;
      if (user) renderChatSection(user);
    });
  }

  const chatForm = document.getElementById('chat-form');
  if (chatForm) {
    chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('chat-input');
      const user = typeof getSessionUser === 'function' ? getSessionUser() : null;
      if (!user || !input || !input.value.trim() || typeof sendChatMessage !== 'function') return;
      sendChatMessage({ channel: activeChatChannel, user, text: input.value });
      input.value = '';
      renderChatSection(user);
    });
  }

  const createRoomForm = document.getElementById('adm-create-room-form');
  if (createRoomForm) {
    createRoomForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (typeof createRoom !== 'function') return;
      createRoom({
        title: document.getElementById('adm-room-title')?.value,
        category: document.getElementById('adm-room-category')?.value,
        schedule: document.getElementById('adm-room-schedule')?.value,
        description: document.getElementById('adm-room-desc')?.value
      });
      e.target.reset();
      showToast('Nova sala criada com sucesso!');
      renderPortalView();
    });
  }

  const addVideoForm = document.getElementById('adm-add-video-form');
  if (addVideoForm) {
    addVideoForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (typeof addDirectVideo !== 'function') return;
      addDirectVideo({
        title: document.getElementById('adm-vid-title')?.value,
        module: document.getElementById('adm-vid-module')?.value,
        directUrl: document.getElementById('adm-vid-url')?.value,
        notes: document.getElementById('adm-vid-notes')?.value
      });
      e.target.reset();
      showToast('Vídeo com link direto adicionado!');
      renderPortalView();
    });
  }

  if (typeof getSessionUser === 'function' && getSessionUser()) {
    renderPortalView();
  }
});

function canUserAccessRoom(user, roomId) {
  if (!user) return false;
  if (user.role === 'ADMIN') return true;
  if (roomId === 'sala-treinamento') return true;
  return Array.isArray(user.rooms) && user.rooms.includes(roomId);
}

function getVioWhatsAppLink(user) {}
  const code = (user && user.affiliateCode) || 'VIO10';
  const shareUrl = 'https://vio.creariscoretech.com/?ref=' + encodeURIComponent(code)