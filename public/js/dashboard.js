const colors = { paid: '#22c55e', pending: '#eab308', overdue: '#ef4444' };
const $ = id => document.getElementById(id);
const el = (tag, text, className = '') => Object.assign(document.createElement(tag), { textContent: text, className });

function fill(id, rows, text, badge) {
  $(id).replaceChildren(...rows.map(row => {
    const li = el('li', text(row));
    if (badge) li.append(el('span', badge(row), 'badge ' + badge(row)));
    return li;
  }));
  if (!rows.length) $(id).replaceChildren(el('li', 'Nothing to show'));
}

function chart(id, type, labels, data, backgroundColor) {
  if (!window.Chart) return;
  Chart.defaults.color = '#ddd';
  new Chart($(id), {
    type,
    data: { labels, datasets: [{ label: id === 'chart' ? 'Rs' : 'Subscriptions', data, backgroundColor }] },
    options: { maintainAspectRatio: false, plugins: { legend: { display: type !== 'bar', labels: { color: '#eee' } } } },
  });
}

(async () => {
  const res = await fetch('/api/dashboard');
  const data = await res.json();
  if (!res.ok) { $('error').textContent = data.error; return; }
  const { collected, remaining } = data.totals;
  const stats = [
    ['Active users', data.users.length], ['Subscriptions', data.subscriptions.length],
    ['Collected', 'Rs ' + collected], ['Remaining', 'Rs ' + remaining], ['Overdue bills', data.overdue.length],
  ];
  $('stats').replaceChildren(...stats.map(([label, value]) => {
    const card = el('div', label, 'panel');
    card.append(el('strong', value));
    return card;
  }));
  fill('subscriptions', data.subscriptions, s => `${s.name}, ${s.plan}`, s => s.status);
  fill('overdue', data.overdue,
    o => `${o.name}: Rs ${o.total}, due ${new Date(o.due_date).toLocaleDateString()}`, () => 'overdue');
  fill('users', data.users, u => `${u.name} (${u.email})`);
  fill('popular', data.popular, p => `${p.name}: ${p.viewers} viewer(s)`);
  const states = Object.keys(colors);
  chart('status-chart', 'doughnut', states,
    states.map(s => data.subscriptions.filter(x => x.status === s).length), Object.values(colors));
  chart('chart', 'bar', ['Collected', 'Remaining'], [collected, remaining], [colors.paid, colors.overdue]);
})();
