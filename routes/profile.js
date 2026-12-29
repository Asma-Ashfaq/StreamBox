const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../database/db');
const router = express.Router();

router.use((req, res, next) =>
  req.session.user ? next() : res.status(401).json({ error: 'Please log in' }));

router.post('/name', async (req, res) => {
  const name = String(req.body.name || '').trim();
  if (!name || name.length > 100) return res.status(400).json({ error: 'Enter your name' });
  try {
    await db.query('UPDATE users SET name = ? WHERE id = ?', [name, req.session.user.id]);
    req.session.user.name = name;
    res.json({ message: 'Name updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not update name' });
  }
});

router.post('/password', async (req, res) => {
  const current = String(req.body.current || '');
  const next = String(req.body.next || '');
  if (next.length < 8) return res.status(400).json({ error: 'New password needs 8+ characters' });
  try {
    const [[user]] = await db.query('SELECT password_hash FROM users WHERE id = ?', [req.session.user.id]);
    if (!user.password_hash) return res.status(400).json({ error: 'You sign in with Google' });
    if (!await bcrypt.compare(current, user.password_hash)) {
      return res.status(401).json({ error: 'Current password is wrong' });
    }
    await db.query('UPDATE users SET password_hash = ? WHERE id = ?',
      [await bcrypt.hash(next, 10), req.session.user.id]);
    res.json({ message: 'Password changed' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not change password' });
  }
});

module.exports = router;
