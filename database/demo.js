// Creates sample accounts for the demo. Run: node database/demo.js YourDemoPassword
// Running it again replaces only the @demo.local accounts.
require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./db');

const people = [
  // name, plan type, bill status, days until due
  ['Ali Khan', 'prepaid', 'paid', 0],
  ['Sara Ahmed', 'prepaid', 'paid', -3],
  ['Hamza Raza', 'postpaid', 'paid', 2],
  ['Ayesha Noor', 'postpaid', 'pending', 5],
  ['Usman Tariq', 'postpaid', 'pending', 6],
  ['Bilal Shah', 'postpaid', 'overdue', -4],
];

async function removeDemo() {
  const demo = "(SELECT id FROM users WHERE email LIKE '%@demo.local')";
  await db.query(`DELETE FROM watch_history WHERE user_id IN ${demo}`);
  await db.query(`DELETE i FROM invoices i JOIN subscriptions s ON s.id = i.subscription_id WHERE s.user_id IN ${demo}`);
  await db.query(`DELETE FROM subscriptions WHERE user_id IN ${demo}`);
  await db.query("DELETE FROM users WHERE email LIKE '%@demo.local'");
}

async function main() {
  const password = process.argv[2] || '';
  if (password.length < 8) throw new Error('Give a password of 8+ characters');
  const hash = await bcrypt.hash(password, 10);
  const [plans] = await db.query('SELECT * FROM plans');
  const [videos] = await db.query('SELECT id FROM videos ORDER BY id');
  await removeDemo();

  for (const [i, [name, type, status, days]] of people.entries()) {
    const email = `${name.split(' ')[0].toLowerCase()}@demo.local`;
    const plan = plans.find(p => p.type === type);
    const [user] = await db.query(
      'INSERT INTO users (name, email, password_hash, last_active) VALUES (?, ?, ?, NOW())', [name, email, hash]);
    const [sub] = await db.query(
      'INSERT INTO subscriptions (user_id, plan_id, paid_until) VALUES (?, ?, IF(?, CURDATE() + INTERVAL 20 DAY, NULL))',
      [user.insertId, plan.id, type === 'prepaid']);
    await db.query(
      'INSERT INTO invoices (subscription_id, amount, late_fee, due_date, status) VALUES (?, ?, ?, CURDATE() + INTERVAL ? DAY, ?)',
      [sub.insertId, plan.price, status === 'overdue' ? 100 : 0, days, status]);
    // Different people watch different videos, so "Most watched" has an order
    for (const video of videos.slice(0, 4).filter((v, n) => i % (n + 1) === 0)) {
      await db.query('INSERT INTO watch_history (user_id, video_id, stopped_at) VALUES (?, ?, 30)', [user.insertId, video.id]);
    }
    console.log(`${email}  ${type}  ${status}`);
  }
}

main().catch(err => { console.error(err.message); process.exitCode = 1; }).finally(() => db.end());
