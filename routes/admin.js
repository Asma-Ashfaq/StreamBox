const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const db = require('../database/db');
const router = express.Router();

// Check for admin BEFORE accepting any upload
router.use((req, res, next) => {
  if (!req.session.user) return res.status(401).json({ error: 'Please log in' });
  if (req.session.user.role !== 'admin') return res.status(403).json({ error: 'Admins only' });
  next();
});

const root = path.join(__dirname, '..');
const allowed = { poster: ['.jpg', '.jpeg', '.png', '.webp'], video: ['.mp4'] };
const folders = { poster: path.join(root, 'public/images/posters'), video: path.join(root, 'videos') };

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, done) => {
      fs.mkdirSync(folders[file.fieldname], { recursive: true });
      done(null, folders[file.fieldname]);
    },
    // Our own random name, never the uploaded one
    filename: (req, file, done) =>
      done(null, crypto.randomUUID() + path.extname(file.originalname).toLowerCase()),
  }),
  fileFilter: (req, file, done) =>
    done(null, !!allowed[file.fieldname]?.includes(path.extname(file.originalname).toLowerCase())),
  limits: { fileSize: 1024 * 1024 * 1024 },
});

const remove = file => file && fs.unlink(file.path, () => {});

router.post('/titles', upload.single('poster'), async (req, res) => {
  const { name = '', type, genre = '', description = '' } = req.body;
  if (!name.trim() || !['movie', 'series'].includes(type)) {
    remove(req.file);
    return res.status(400).json({ error: 'Enter a name and type' });
  }
  try {
    const poster = req.file ? '/images/posters/' + req.file.filename : null;
    const [result] = await db.query(
      'INSERT INTO titles (name, type, genre, description, poster_url) VALUES (?, ?, ?, ?, ?)',
      [name.trim(), type, genre.trim(), description.trim(), poster]);
    res.json({ id: result.insertId });
  } catch (err) {
    console.error(err);
    remove(req.file);
    res.status(500).json({ error: 'Could not save title' });
  }
});

router.post('/videos', upload.single('video'), async (req, res) => {
  const fail = (status, error) => { remove(req.file); res.status(status).json({ error }); };
  if (!req.file) return fail(400, 'Choose an MP4 file');
  try {
    const [[title]] = await db.query('SELECT * FROM titles WHERE id = ?', [req.body.titleId]);
    if (!title) return fail(400, 'Choose a title');
    const series = title.type === 'series';
    const season = series ? Number(req.body.season) : null;
    const episode = series ? Number(req.body.episode) : null;
    const duration = Math.round(Number(req.body.duration));
    if (!(duration > 0)) return fail(400, 'Could not read the video length');
    if (series && !(season > 0 && episode > 0)) return fail(400, 'Enter season and episode numbers');
    const [same] = await db.query(
      'SELECT id FROM videos WHERE title_id = ? AND season <=> ? AND episode <=> ?', [title.id, season, episode]);
    if (same.length) return fail(409, 'That video already exists');
    await db.query(
      'INSERT INTO videos (title_id, name, season, episode, duration_seconds, video_url) VALUES (?, ?, ?, ?, ?, ?)',
      [title.id, req.body.name?.trim() || title.name, season, episode, duration, '/videos/' + req.file.filename]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    fail(500, 'Could not save video');
  }
});

// Delete a file only if it was uploaded on the site and nothing else uses it
async function removeUnused(url) {
  if (!url || !/^[0-9a-f-]{36}\.\w+$/.test(path.basename(url))) return;
  const [[{ used }]] = await db.query(
    `SELECT (SELECT COUNT(*) FROM videos WHERE video_url = ?) +
            (SELECT COUNT(*) FROM titles WHERE poster_url = ?) AS used`, [url, url]);
  if (Number(used)) return;
  const folder = url.startsWith('/videos/') ? folders.video : folders.poster;
  fs.unlink(path.join(folder, path.basename(url)), () => {});
}

router.delete('/titles/:id', async (req, res) => {
  try {
    const [[title]] = await db.query('SELECT * FROM titles WHERE id = ?', [req.params.id]);
    if (!title) return res.status(404).json({ error: 'Title not found' });
    const [videos] = await db.query('SELECT video_url FROM videos WHERE title_id = ?', [title.id]);
    await db.query('DELETE h FROM watch_history h JOIN videos v ON v.id = h.video_id WHERE v.title_id = ?', [title.id]);
    await db.query('DELETE FROM videos WHERE title_id = ?', [title.id]);
    await db.query('DELETE FROM titles WHERE id = ?', [title.id]);
    for (const v of videos) await removeUnused(v.video_url);
    await removeUnused(title.poster_url);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not delete title' });
  }
});

router.delete('/videos/:id', async (req, res) => {
  try {
    const [[video]] = await db.query('SELECT * FROM videos WHERE id = ?', [req.params.id]);
    if (!video) return res.status(404).json({ error: 'Video not found' });
    await db.query('DELETE FROM watch_history WHERE video_id = ?', [video.id]);
    await db.query('DELETE FROM videos WHERE id = ?', [video.id]);
    await removeUnused(video.video_url);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not delete video' });
  }
});

module.exports = router;
