const $ = id => document.getElementById(id);
let signup = false;

$('toggle').addEventListener('click', e => {
  e.preventDefault();
  signup = !signup;
  $('name').hidden = !signup;
  $('heading').textContent = $('submit').textContent = signup ? 'Sign up' : 'Log in';
  $('toggle').textContent = signup ? 'Have an account? Log in' : 'New here? Create an account';
  $('message').textContent = '';
});

$('form').addEventListener('submit', async e => {
  e.preventDefault();
  try {
    const res = await fetch('/api/auth/' + (signup ? 'signup' : 'login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: $('name').value, email: $('email').value, password: $('password').value }),
    });
    const data = await res.json();
    if (!res.ok) { $('message').textContent = data.error; return; }
    location.href = '/';
  } catch {
    $('message').textContent = 'Cannot reach the server.';
  }
});
