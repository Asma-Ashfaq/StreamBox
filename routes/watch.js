const express = require('express');
const db = require('../database/db');
const router = express.Router();

// Public details page: no video links are sent from here
router.get('/titles/:id', async (req, res) => {
  try {
    const [[title]] = await db.query('SELECT * FROM titles WHERE id = ?', [req.params.id]);
    if (!title) return res.status(404).json({ error: 'Title not found' });
    const [videos] = await db.query(
      'SELECT id, name, season, episode, duration_seconds FROM videos WHERE title_id = ? ORDER BY season, episode',
      [title.id]);
    res.json({ title, videos });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load title' });
  }
});

router.use((req, res, next) => {
  if (!req.session.user) return res.status(401).json({ error: 'Please log in' });
  next();
});

// All videos of a title, with the time this user stopped at
router.get('/titles/:id/videos', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT v.*, COALESCE(h.stopped_at, 0) AS stopped_at FROM videos v
       LEFT JOIN watch_history h ON h.video_id = v.id AND h.user_id = ?
       WHERE v.title_id = ? ORDER BY v.season, v.episode`,
      [req.session.user.id, req.params.id]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load videos' });
  }
});

router.post('/history/:videoId', async (req, res) => {
  const time = Math.max(0, Math.floor(Number(req.body.time) || 0));
  try {
    await db.query(
      `INSERT INTO watch_history (user_id, video_id, stopped_at) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE stopped_at = ?`,
      [req.session.user.id, req.params.videoId, time, time]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not save progress' });
  }
});

module.exports = router;
