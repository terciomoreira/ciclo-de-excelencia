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

function removeMemberById(userId) {
  if (typeof getAllUsers !== 'function' || typeof saveAllUsers !== 'function') return;
  const users = getAllUsers().filter((u) => u.id !== userId);
  saveAllUsers(users);
}

function deleteRoomActivityById(roomId, activityId) {
  if (typeof getRooms !== 'function') return;
  const rooms = getRooms();
  const room = rooms.find((r) => r.id === roomId);
  if (!room || !Array.isArray(room.activities)) return;
  room.activities = room.activities.filter((a) => a.id !== activityId);
  if (typeof STORAGE_KEYS !== 'undefined' && STORAGE_KEYS.ROOMS) {
    localStorage.setItem(STORAGE_KEYS.ROOMS, JSON.stringify(rooms));
  }
}

function deleteVideoById(videoId) {
  if (typeof getVideos !== 'function') return;
  const videos = getVideos().filter((v) => v.id !== videoId);
  if (typeof STORAGE_KEYS !== 'undefined' && STORAGE_KEYS.VIDEOS) {
    localStorage.setItem(STORAGE_KEYS.VIDEOS, JSON.stringify(videos));
  }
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

      const pts = Number(user.points) || 0;
      const overdue = typeof isOverdueMoreThanTwoMonths === 'function' && isOverdueMoreThanTwoMonths(user);
      const statusBadge = overdue
        ? `<span class="tag tag-pendente">Bloqueada (+2 meses sem pagar)</span>`
        : `<span class="tag tag-ativa">Ativa (${pts} pts = ${pts} €)</span>`;

      const isAdmin = user.role === 'ADMIN';
      const roleButtonHtml = `
        <div style="margin-top:0.35rem;display:flex;gap:0.35rem;flex-wrap:wrap;">
          <button
            type="button"
            class="btn btn-sm ${isAdmin ? 'btn-bordo' : 'btn-outline-bordo'}"
            data-toggle-role-user="${escapeAdminHtml(user.id)}"
          >
            ${isAdmin ? 'ADM (remover ADM)' : 'Promover a ADM'}
          </button>
          <button
            type="button"
            class="btn btn-sm btn-outline-bordo"
            data-remove-user="${escapeAdminHtml(user.id)}"
          >
            Retirar Membro
          </button>
        </div>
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

  containerEl.querySelectorAll('[data-remove-user]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetUserId = btn.getAttribute('data-remove-user');
      removeMemberById(targetUserId);
      if (typeof onToggleRoomCallback === 'function') {
        onToggleRoomCallback();
      }
    });
  });
}
