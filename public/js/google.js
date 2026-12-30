window.addEventListener('load', async () => {
  const { clientId } = await (await fetch('/api/auth/google/config')).json();
  if (!clientId || !window.google) return;
  google.accounts.id.initialize({
    client_id: clientId,
    callback: async ({ credential }) => {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential }),
      });
      if (res.ok) location.href = '/';
      else document.getElementById('message').textContent = (await res.json()).error;
    },
  });
  google.accounts.id.renderButton(document.getElementById('google'), { theme: 'outline', size: 'large' });
});
