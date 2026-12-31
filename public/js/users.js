(async function load() {
  const res = await fetch('/api/users');
  if (!res.ok) return;
  const users = await res.json();
  document.getElementById('manage').replaceChildren(...users.map(u => {
    const li = document.createElement('li');
    li.textContent = `${u.name} (${u.email}), ${u.role}${u.blocked ? ', BLOCKED' : ''} `;
    if (u.role !== 'admin') {
      const button = document.createElement('button');
      button.textContent = u.blocked ? 'Unblock' : 'Block';
      button.style.margin = '4px 0';
      button.onclick = async () => {
        await fetch(`/api/users/${u.id}/block`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ blocked: !u.blocked }),
        });
        load();
      };
      li.append(button);
    }
    return li;
  }));
})();
