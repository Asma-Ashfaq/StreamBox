require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');
const db = require('./database/db');
const billing = require('./routes/billing');
const app = express();

app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-only-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax' },
}));
// Recommended by Google for sign-in on localhost
app.use((req, res, next) => { res.set('Referrer-Policy', 'no-referrer-when-downgrade'); next(); });
app.use(express.static('public'));
// A blocked user loses access at once, even if already logged in
app.use(async (req, res, next) => {
  if (!req.session.user) return next();
  try {
    const [[user]] = await db.query('SELECT blocked FROM users WHERE id = ?', [req.session.user.id]);
    if (user && !user.blocked) return next();
    req.session.destroy(() => res.status(401).json({ error: 'Your account is blocked' }));
  } catch (err) {
    next(err);
  }
});
// Videos are outside public/, so only paying users can open them
app.use('/videos', billing.requireLogin, billing.requireAccess, express.static(path.join(__dirname, 'videos')));
app.use('/api/auth/google', require('./routes/google'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/billing', billing.router);
app.use('/api/mylist', require('./routes/mylist'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/profile', require('./routes/profile'));
app.use('/api/users', require('./routes/users'));
app.use('/api/recommendations', require('./routes/recommend'));
app.use('/api/dashboard', require('./routes/dashboard'));

app.get('/api/titles', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM titles WHERE name LIKE ?', [`%${req.query.search || ''}%`]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load titles' });
  }
});

app.use('/api/titles/:id/videos', billing.requireLogin, billing.requireAccess);
app.use('/api', require('./routes/watch'));

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Running on http://localhost:${port}`));
