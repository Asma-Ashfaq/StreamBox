const express = require('express');
const { OAuth2Client } = require('google-auth-library');
const db = require('../database/db');
const router = express.Router();
const client = new OAuth2Client();

router.get('/config', (req, res) => res.json({ clientId: process.env.GOOGLE_CLIENT_ID || null }));

router.post('/', async (req, res) => {
  try {
    // Check that the token really came from Google and was made for this app
    const ticket = await client.verifyIdToken({
      idToken: req.body.credential, audience: process.env.GOOGLE_CLIENT_ID,
    });
    const { sub, email, name, email_verified } = ticket.getPayload();
    if (!email_verified) return res.status(401).json({ error: 'Google email not verified' });

    let [[user]] = await db.query('SELECT * FROM users WHERE google_id = ?', [sub]);
    if (!user) {
      const [[same]] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
      if (same) return res.status(409).json({ error: 'This email already has a password. Log in with it.' });
      const [result] = await db.query(
        'INSERT INTO users (name, email, google_id) VALUES (?, ?, ?)', [name || email, email, sub]);
      user = { id: result.insertId, name: name || email, role: 'user' };
    }
    if (user.blocked) return res.status(403).json({ error: 'Your account is blocked' });
    await db.query('UPDATE users SET last_active = NOW() WHERE id = ?', [user.id]);
    req.session.regenerate(err => {
      if (err) return res.status(500).json({ error: 'Could not log in' });
      req.session.user = { id: user.id, name: user.name, role: user.role };
      res.json(req.session.user);
    });
  } catch (err) {
    console.error(err.message);
    res.status(401).json({ error: 'Google sign-in failed' });
  }
});

module.exports = router;
