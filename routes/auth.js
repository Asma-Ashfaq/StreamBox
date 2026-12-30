const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../database/db');
const router = express.Router();

// Log the user in with a fresh session
function startSession(req, res, user) {
  req.session.regenerate(err => {
    if (err) return res.status(500).json({ error: 'Could not log in' });
    req.session.user = { id: user.id, name: user.name, role: user.role };
    res.json(req.session.user);
  });
}

router.post('/signup', async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!name || !email.includes('@') || password.length < 8) {
    return res.status(400).json({ error: 'Enter a name, a valid email and a password of 8+ characters' });
  }
  try {
    const hash = await bcrypt.hash(password, 10);
    const [result] = await db.query('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)', [name, email, hash]);
    startSession(req, res, { id: result.insertId, name, role: 'user' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Email already registered' });
    console.error(err);
    res.status(500).json({ error: 'Signup failed' });
  }
});

router.post('/login', async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  try {
    const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    const user = rows[0];
    const ok = user && user.password_hash && await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ error: 'Wrong email or password' });
    if (user.blocked) return res.status(403).json({ error: 'Your account is blocked' });
    await db.query('UPDATE users SET last_active = NOW() WHERE id = ?', [user.id]);
    startSession(req, res, user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Login failed' });
  }
});

router.get('/me', (req, res) => res.json(req.session.user || null));
router.post('/logout', (req, res) => req.session.destroy(() => res.json({ ok: true })));

module.exports = router;
