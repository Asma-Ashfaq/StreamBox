const express = require('express');
const db = require('../database/db');
const router = express.Router();

router.use((req, res, next) =>
  req.session.user ? next() : res.status(401).json({ error: 'Please log in' }));

const safe = fn => (req, res) => fn(req, res).catch(err => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
});

router.get('/', safe(async (req, res) => {
  const [rows] = await db.query(
    'SELECT t.* FROM my_list m JOIN titles t ON t.id = m.title_id WHERE m.user_id = ? ORDER BY t.name',
    [req.session.user.id]);
  res.json(rows);
}));

// Newest unfinished video of each title
router.get('/continue', safe(async (req, res) => {
  const [rows] = await db.query(
    `SELECT t.id, t.name, t.poster_url, v.id AS video_id, v.name AS video_name
     FROM watch_history h
     JOIN videos v ON v.id = h.video_id
     JOIN titles t ON t.id = v.title_id
     WHERE h.user_id = ? AND h.stopped_at > 0
     ORDER BY h.updated_at DESC`, [req.session.user.id]);
  res.json(rows.filter((row, i) => rows.findIndex(r => r.id === row.id) === i));
}));

router.post('/:titleId', safe(async (req, res) => {
  const values = [req.session.user.id, req.params.titleId];
  if (req.body.saved) {
    await db.query('INSERT IGNORE INTO my_list (user_id, title_id) VALUES (?, ?)', values);
  } else {
    await db.query('DELETE FROM my_list WHERE user_id = ? AND title_id = ?', values);
  }
  res.json({ ok: true });
}));

module.exports = router;
