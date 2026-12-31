const express = require('express');
const db = require('../database/db');
const router = express.Router();

router.get('/', async (req, res) => {
  if (!req.session.user) return res.status(401).json({ error: 'Please log in' });
  if (req.session.user.role !== 'admin') return res.status(403).json({ error: 'Admins only' });
  try {
    await db.query(`UPDATE invoices SET status = 'overdue', late_fee = 100
      WHERE status = 'pending' AND due_date < CURDATE()`);
    const [users] = await db.query(`SELECT name, email FROM users
      WHERE blocked = 0 AND (last_active >= NOW() - INTERVAL 30 DAY
      OR id IN (SELECT user_id FROM watch_history WHERE updated_at >= NOW() - INTERVAL 30 DAY))`);
    const [subscriptions] = await db.query(`
      SELECT u.name, p.name AS plan,
        CASE
          WHEN SUM(i.status = 'overdue') > 0 THEN 'overdue'
          WHEN SUM(i.status = 'pending') > 0 THEN 'pending'
          WHEN p.type = 'prepaid' AND (s.paid_until IS NULL OR s.paid_until < CURDATE()) THEN 'pending'
          ELSE 'paid'
        END AS status
      FROM subscriptions s
      JOIN users u ON u.id = s.user_id
      JOIN plans p ON p.id = s.plan_id
      LEFT JOIN invoices i ON i.subscription_id = s.id
      WHERE s.status = 'active'
      GROUP BY s.id, u.name, p.name, p.type, s.paid_until`);
    const [[totals]] = await db.query(`SELECT
      COALESCE(SUM(IF(status = 'paid', amount + late_fee, 0)), 0) AS collected,
      COALESCE(SUM(IF(status <> 'paid', amount + late_fee, 0)), 0) AS remaining
      FROM invoices`);
    const [overdue] = await db.query(`SELECT u.name, i.amount + i.late_fee AS total, i.due_date
      FROM invoices i
      JOIN subscriptions s ON s.id = i.subscription_id
      JOIN users u ON u.id = s.user_id
      WHERE i.status = 'overdue'`);
    const [popular] = await db.query(`SELECT t.name, COUNT(DISTINCT h.user_id) AS viewers
      FROM watch_history h JOIN videos v ON v.id = h.video_id JOIN titles t ON t.id = v.title_id
      GROUP BY t.id, t.name ORDER BY viewers DESC, t.name LIMIT 5`);
    res.json({ users, subscriptions, totals, overdue, popular });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load dashboard' });
  }
});

module.exports = router;
