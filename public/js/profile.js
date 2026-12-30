for (const [formId, url] of [['name-form', 'name'], ['password-form', 'password']]) {
  document.getElementById(formId).addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.target;
    const res = await fetch('/api/profile/' + url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    const data = await res.json();
    document.getElementById('message').textContent = data.message || data.error;
    if (res.ok) form.reset();
  });
}
