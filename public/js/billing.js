const $ = id => document.getElementById(id);
const el = (tag, text, className = '') => Object.assign(document.createElement(tag), { textContent: text, className });
const date = d => new Date(d).toLocaleDateString();
const info = {
  prepaid: 'Top up first. Each payment from your wallet gives 30 days of access.',
  postpaid: 'Watch now, pay the bill within 7 days. Late payment adds Rs 100.',
};

async function send(url, body, done) {
  const res = await fetch('/api/billing/' + url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}),
  });
  $('message').textContent = res.ok ? done : (await res.json()).error;
  if (res.ok) load();
}

async function load() {
  const res = await fetch('/api/billing');
  if (res.status === 401) return (location.href = 'login.html');
  if (!res.ok) return ($('status').textContent = 'Could not load billing.');
  const { access, sub, plans, invoices } = await res.json();
  $('status').textContent = access.ok
    ? `You can watch. Plan: ${sub.plan}${sub.type === 'prepaid' ? `, paid until ${date(sub.paid_until)}` : ''}`
    : access.reason;

  $('plans').replaceChildren(...plans.map(p => {
    const current = sub?.plan_id === p.id;
    const card = el('div', '', 'panel plan' + (current ? ' current' : ''));
    const button = el('button', current ? 'Your plan' : 'Choose plan');
    button.disabled = current;
    button.onclick = () => send('subscribe', { planId: p.id }, 'Plan updated.');
    card.append(el('h2', p.name), el('strong', `Rs ${Number(p.price)} / month`), el('p', info[p.type]), button);
    return card;
  }));

  $('topup').hidden = sub?.type !== 'prepaid';
  $('balance').textContent = `Balance: Rs ${Number(sub?.balance || 0)}`;
  $('invoices').replaceChildren(...invoices.map(i => {
    const total = Number(i.amount) + Number(i.late_fee);
    const late = Number(i.late_fee) ? ` (includes late fee Rs ${Number(i.late_fee)})` : '';
    const li = el('li', `#${i.id}: Rs ${total}${late}, due ${date(i.due_date)}`);
    li.append(el('span', i.status, 'badge ' + i.status));
    if (i.status !== 'paid') {
      const pay = el('button', 'Pay (demo)');
      pay.onclick = () => confirm(`Pay Rs ${total}?`) && send('pay/' + i.id, {}, 'Payment received.');
      li.append(pay);
    }
    return li;
  }));
  if (!invoices.length) $('invoices').replaceChildren(el('li', 'No invoices yet'));
}

$('add').onclick = () => send('topup', { amount: $('amount').value }, 'Wallet updated.');
load();
