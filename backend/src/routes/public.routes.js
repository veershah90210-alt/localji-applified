const express = require('express');
const { getDb } = require('../db/connection');
const { authenticate } = require('../middleware/auth');
const indianCities = require('../data/indianCities');

const router = express.Router();

router.get('/get-version', (_req, res) => {
  return res.json({
    success: 1,
    status: 'success',
    data: {
      android_version: '1.0.0',
      ios_version: '1.0.0',
      force_update: false,
    },
  });
});

router.get('/categories', (_req, res) => {
  const db = getDb();
  const rows = db
    .prepare('SELECT id, name, icon FROM categories WHERE is_active = 1 ORDER BY name ASC')
    .all();
  return res.json({
    success: 1,
    status: 'success',
    data: rows,
  });
});

router.get('/cities', (_req, res) => {
  const db = getDb();
  const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM cities').get();
  if ((countRow?.cnt || 0) < indianCities.length) {
    const insertCity = db.prepare(
      'INSERT OR IGNORE INTO cities (name, state, latitude, longitude) VALUES (?, ?, ?, ?)',
    );
    for (const city of indianCities) {
      insertCity.run(...city);
    }
  }
  const rows = db.prepare('SELECT id, name, state, latitude, longitude FROM cities ORDER BY name ASC').all();
  return res.json({
    success: 1,
    status: 'success',
    data: rows,
  });
});

router.get('/notifications', authenticate, (req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      'SELECT id, title, body, type, is_read, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
    )
    .all(req.user.id);
  return res.json({
    success: 1,
    status: 'success',
    data: rows,
  });
});

router.post('/notifications/read', authenticate, (req, res) => {
  const { id } = req.body || {};
  const db = getDb();
  if (id) {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(
      id,
      req.user.id,
    );
  } else {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.user.id);
  }
  return res.json({
    success: 1,
    status: 'success',
    message: 'Notification updated',
  });
});

module.exports = router;
