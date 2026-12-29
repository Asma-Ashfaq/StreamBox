const express = require('express');
const db = require('../database/db');
const router = express.Router();
const LATE_FEE = 100;

const safe = fn => (req, res, next) => fn(req, res, next).catch(err => {
  console.error(err);
  res.status(500).json({ error: 'Billing error' });
});

const requireLogin = (req, res, next) =>
  req.session.user ? next() : res.status(401).json({ error: 'Please log in' });

async function getSubscription(userId) {
  const [rows] = await db.query(
    `SELECT s.*, p.type, p.price, p.name AS plan, s.paid_until >= CURDATE() AS covered
     FROM subscriptions s JOIN plans p ON p.id = s.plan_id WHERE s.user_id = ?`, [userId]);
  return rows[0];
}

async function addInvoice(sub) {
  // At most one invoice every 30 days (due 7 days after it is created)
  const [result] = await db.query(
    `INSERT INTO invoices (subscription_id, amount, due_date)
     SELECT ?, ?, CURDATE() + INTERVAL 7 DAY FROM DUAL WHERE NOT EXISTS
     (SELECT 1 FROM invoices WHERE subscription_id = ? AND due_date > CURDATE() - INTERVAL 23 DAY)`,
    [sub.id, sub.price, sub.id]);
  if (result.affectedRows) console.log(`Demo email: new bill of Rs ${sub.price} for subscription ${sub.id}`);
}

// Updates the bills, then says whether this user may watch
async function checkAccess(userId) {
  let sub = await getSubscription(userId);
  if (!sub) return { ok: false, reason: 'Choose a plan to start watching.' };

  await db.query(
    `UPDATE invoices SET status = 'overdue', late_fee = ?
     WHERE subscription_id = ? AND status = 'pending' AND due_date < CURDATE()`, [LATE_FEE, sub.id]);
  const [late] = await db.query(
    "SELECT id FROM invoices WHERE subscription_id = ? AND status = 'overdue'", [sub.id]);
  if (late.length) return { ok: false, reason: 'Your bill is overdue. Pay it to continue.' };

  if (sub.type === 'postpaid') {
    await addInvoice(sub);
    return { ok: true };
  }
  if (sub.covered) return { ok: true };
  const [paid] = await db.query(
    `UPDATE subscriptions SET balance = balance - ?, paid_until = CURDATE() + INTERVAL 29 DAY
     WHERE id = ? AND balance >= ? AND (paid_until IS NULL OR paid_until < CURDATE())`,
    [sub.price, sub.id, sub.price]);
  if (paid.affectedRows) {
    // Record the charge so the dashboard can count it as collected
    await db.query(
      "INSERT INTO invoices (subscription_id, amount, due_date, status) VALUES (?, ?, CURDATE(), 'paid')",
      [sub.id, sub.price]);
  }
  return paid.affectedRows ? { ok: true } : { ok: false, reason: 'Not enough balance. Please top up.' };
}

const requireAccess = safe(async (req, res, next) => {
  const access = await checkAccess(req.session.user.id);
  if (!access.ok) return res.status(403).json({ error: access.reason });
  next();
});

router.use(requireLogin);

router.get('/', safe(async (req, res) => {
  const userId = req.session.user.id;
  const access = await checkAccess(userId);
  const sub = await getSubscription(userId);
  const [plans] = await db.query('SELECT * FROM plans');
  const [invoices] = await db.query(
    'SELECT * FROM invoices WHERE subscription_id = ? ORDER BY id DESC', [sub ? sub.id : 0]);
  res.json({ access, sub: sub || null, plans, invoices });
}));

router.post('/subscribe', safe(async (req, res) => {
  const userId = req.session.user.id;
  const [[plan]] = await db.query('SELECT * FROM plans WHERE id = ?', [req.body.planId]);
  if (!plan) return res.status(400).json({ error: 'Plan not found' });
  const sub = await getSubscription(userId);
  if (sub) {
    const [unpaid] = await db.query(
      "SELECT id FROM invoices WHERE subscription_id = ? AND status <> 'paid'", [sub.id]);
    if (unpaid.length) return res.status(400).json({ error: 'Pay your bill before changing plans' });
    await db.query('UPDATE subscriptions SET plan_id = ? WHERE id = ?', [plan.id, sub.id]);
  } else {
    await db.query('INSERT INTO subscriptions (user_id, plan_id) VALUES (?, ?)', [userId, plan.id]);
  }
  await checkAccess(userId);
  res.json({ ok: true });
}));

router.post('/topup', safe(async (req, res) => {
  const amount = Number(req.body.amount);
  if (!(amount > 0 && amount <= 10000)) return res.status(400).json({ error: 'Enter 1 to 10000' });
  const sub = await getSubscription(req.session.user.id);
  if (!sub || sub.type !== 'prepaid') return res.status(400).json({ error: 'Choose the prepaid plan first' });
  await db.query('UPDATE subscriptions SET balance = balance + ? WHERE id = ?', [amount, sub.id]);
  res.json({ ok: true });
}));

router.post('/pay/:id', safe(async (req, res) => {
  await db.query(
    `UPDATE invoices i JOIN subscriptions s ON s.id = i.subscription_id
     SET i.status = 'paid' WHERE i.id = ? AND s.user_id = ?`, [req.params.id, req.session.user.id]);
  res.json({ ok: true });
}));

module.exports = { router, requireLogin, requireAccess };
