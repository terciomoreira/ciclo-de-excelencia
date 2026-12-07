function renderAdminUsersTable(containerEl, onToggleRoomCallback) {
  const users = getAllUsers();
  const rooms = getRooms();

  const rowsHtml = users
    .map((user) => {
      const userRoomTags = user.rooms.length
        ? user.rooms
            .map((rId) => {
              const roomObj = rooms.find((r) => r.id === rId);
              return `<span class="tag tag-sala">${roomObj ? roomObj.title : rId}</span>`;
            })
            .join('')
        : `<span style="color:var(--texto-suave);font-size:0.8rem;">Nenhuma sala</span>`;

      const roomButtonsHtml = rooms
        .map((room) => {
          const isMember = user.rooms.includes(room.id);
          return `
            <button
              type="button"
              class="btn btn-sm ${isMember ? 'btn-bordo' : 'btn-outline-bordo'}"
              style="margin:0.15rem;"
              data-admin-user="${user.id}"
              data-admin-room="${room.id}"
            >
              ${isMember ? '✓ ' : '+ '}${room.title}
            </button>
          `;
        })
        .join('');

      const statusBadge =
        user.subscriptionStatus === 'ATIVA'
          ? `<span class="tag tag-ativa">Ativa (25 €/mês)</span>`
          : `<span class="tag tag-pendente">Pendente (25 €/mês)</span>`;

      return `
        <tr>
          <td>
            <strong>${user.name}</strong><br />
            <span style="font-size:0.8rem;color:var(--texto-suave);">${user.email}</span><br />
            <span class="tag tag-sala">${user.role === 'ADMIN' ? 'ADM' : 'MEMBRO'}</span>
            ${statusBadge}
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
      toggleUserRoomMembership(targetUserId, targetRoomId);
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
      vioPricesUrl: 'https://vio.creariscoretech.com/#precos?ref=' + encodeURIComponent(code),
      paymentUrl: 'https://buy.stripe.com/8x24gz3J6cA384d9461Nu03'
    };
  });
}

