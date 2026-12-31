const express = require('express');
const db = require('../database/db');
const router = express.Router();

router.use((req, res, next) => {
  if (!req.session.user) return res.status(401).json({ error: 'Please log in' });
  if (req.session.user.role !== 'admin') return res.status(403).json({ error: 'Admins only' });
  next();
});

router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id, name, email, role, blocked FROM users ORDER BY name');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load users' });
  }
});

router.post('/:id/block', async (req, res) => {
  if (Number(req.params.id) === req.session.user.id) {
    return res.status(400).json({ error: 'You cannot block yourself' });
  }
  try {
    await db.query('UPDATE users SET blocked = ? WHERE id = ?', [req.body.blocked ? 1 : 0, req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not update user' });
  }
});

module.exports = router;
