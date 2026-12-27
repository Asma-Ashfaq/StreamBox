const express = require('express');
const db = require('../database/db');
const router = express.Router();

// Unwatched titles, those from the user's most watched genres first
router.get('/', async (req, res) => {
  if (!req.session.user) return res.json([]);
  const userId = req.session.user.id;
  try {
    const [rows] = await db.query(
      `SELECT t.id, t.name, t.genre, t.poster_url, COALESCE(g.score, 0) AS score
       FROM titles t
       LEFT JOIN (
         SELECT t2.genre, COUNT(*) AS score FROM watch_history h
         JOIN videos v ON v.id = h.video_id
         JOIN titles t2 ON t2.id = v.title_id
         WHERE h.user_id = ? GROUP BY t2.genre
       ) g ON g.genre = t.genre
       WHERE t.id NOT IN (
         SELECT v.title_id FROM watch_history h JOIN videos v ON v.id = h.video_id WHERE h.user_id = ?
       )
       ORDER BY score DESC, t.name LIMIT 5`, [userId, userId]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load recommendations' });
  }
});

module.exports = router;
