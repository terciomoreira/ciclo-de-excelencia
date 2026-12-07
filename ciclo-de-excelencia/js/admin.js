function escapeAdminHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"')
    .replace(/'/g, '');
}

function toggleUserAdminRole(userId) {
  if (typeof getAllUsers !== 'function' || typeof saveAllUsers !== 'function') return null;
  const users = getAllUsers();
  let updatedUser = null;

  const nextUsers = users.map((u) => {
    if (u.id === userId) {
      const nextRole = u.role === 'ADMIN' ? 'MEMBER' : 'ADMIN';
      updatedUser = { ...u, role: nextRole };
      return updatedUser;
    }
    return u;
  });

  saveAllUsers(nextUsers);
  return updatedUser;
}

function renderAdminUsersTable(containerEl, onToggleRoomCallback) {
  const users = getAllUsers();
  const rooms = getRooms();

  const rowsHtml = users
    .map((user) => {
      const userRoomTags = Array.isArray(user.rooms) && user.rooms.length
        ? user.rooms
            .map((rId) => {
              const roomObj = rooms.find((r) => r.id === rId);
              const label = roomObj ? roomObj.title : rId;
              return `<span class="tag tag-sala">${escapeAdminHtml(label)}</span>`;
            })
            .join('')
        : `<span style="color:var(--texto-suave);font-size:0.8rem;">Nenhuma sala</span>`;

      const roomButtonsHtml = rooms
        .map((room) => {
          const isMember = Array.isArray(user.rooms) && user.rooms.includes(room.id);
          return `
            <button
              type="button"
              class="btn btn-sm ${isMember ? 'btn-bordo' : 'btn-outline-bordo'}"
              style="margin:0.15rem;"
              data-admin-user="${escapeAdminHtml(user.id)}"
              data-admin-room="${escapeAdminHtml(room.id)}"
            >
              ${isMember ? '✓ ' : '+ '}${escapeAdminHtml(room.title)}
            </button>
          `;
        })
        .join('');

      const priceEur = Number(user.monthlyPriceEur) || 30;
      const statusBadge =
        user.subscriptionStatus === 'ATIVA'
          ? `<span class="tag tag-ativa">Ativa (${priceEur} €/mês)</span>`
          : `<span class="tag tag-pendente">Pendente (${priceEur} €/mês)</span>`;

      const isAdmin = user.role === 'ADMIN';
      const roleButtonHtml = `
        <button
          type="button"
          class="btn btn-sm ${isAdmin ? 'btn-bordo' : 'btn-outline-bordo'}"
          style="margin-top:0.35rem;"
          data-toggle-role-user="${escapeAdminHtml(user.id)}"
        >
          ${isAdmin ? 'ADM (remover ADM)' : 'Promover a ADM'}
        </button>
      `;

      return `
        <tr>
          <td>
            <strong>${escapeAdminHtml(user.name)}</strong><br />
            <span style="font-size:0.8rem;color:var(--texto-suave);">${escapeAdminHtml(user.email)}</span><br />
            <span class="tag tag-sala">${isAdmin ? 'ADM' : 'MEMBRO'}</span>
            ${statusBadge}<br />
            ${roleButtonHtml}
          </td>
          <td>${userRoomTags}</td>
          <td>${roomButtonsHtml}</td>
        </tr>
      `;
    })
    .join('');

  containerEl.innerHTML = `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Usuária / Perfil</th>
            <th>Salas em que Participa</th>
            <th>Gerir Participação nas Salas</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;

  containerEl.querySelectorAll('[data-admin-user]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetUserId = btn.getAttribute('data-admin-user');
      const targetRoomId = btn.getAttribute('data-admin-room');
      if (typeof toggleUserRoomMembership === 'function') {
        toggleUserRoomMembership(targetUserId, targetRoomId);
      }
      if (typeof onToggleRoomCallback === 'function') {
        onToggleRoomCallback();
      }
    });
  });

  containerEl.querySelectorAll('[data-toggle-role-user]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetUserId = btn.getAttribute('data-toggle-role-user');
      toggleUserAdminRole(targetUserId);
      if (typeof onToggleRoomCallback === 'function') {
        onToggleRoomCallback();
      }
    });
  });
}

function getAdminVioLinksSummary() {
  const users = typeof getAllUsers === 'function' ? getAllUsers() : [];
  return users.map(function (u) {
    const code = u.affiliateCode || 'VIO10';
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      iban: u.iban || '',
      vioUrl: 'https://vio.creariscoretech.com/',
      vioPricesUrl: 'https://vio.creariscoretech.com/?ref=' + encodeURIComponent(code) + '#precos',
      paymentUrl: 'https://buy.stripe.com/8x24gz3J6cA384d9461Nu03'
    };
  });
}