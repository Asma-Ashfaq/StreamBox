(async () => {
  const nav = document.createElement('nav');
  const link = (text, href, className = '') => {
    const a = document.createElement('a');
    a.textContent = text;
    a.href = href;
    a.className = className;
    nav.append(a);
  };
  link('StreamBox', '/', 'brand');
  link('Home', '/');
  link('Plans and billing', '/billing.html');
  document.body.prepend(nav);

  const res = await fetch('/api/auth/me');
  const user = res.ok ? await res.json() : null;
  if (!user) return link('Log in', '/login.html');
  link('Profile', '/profile.html');
  if (user.role === 'admin') {
    link('Dashboard', '/dashboard.html');
    link('Add content', '/add.html');
  }
  const button = document.createElement('button');
  button.textContent = `Log out (${user.name})`;
  button.onclick = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    location.href = '/';
  };
  nav.append(button);
})();
