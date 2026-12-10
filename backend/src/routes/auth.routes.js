const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const env = require('../config/env');
const { getDb, withTransaction } = require('../db/connection');
const { authenticate } = require('../middleware/auth');
const { sha256 } = require('../utils/crypto');
const { recordAuditLog } = require('../utils/audit');

const router = express.Router();

function issueTokens(db, user) {
  const accessToken = jwt.sign(
    { sub: user.id, role: user.role },
    env.jwtAccessSecret,
    { expiresIn: env.jwtAccessExpiresIn },
  );
  const rawRefresh = crypto.randomBytes(32).toString('hex');
  const refreshHash = sha256(rawRefresh);
  const expiresAt = new Date(Date.now() + 30 * 86400000).toISOString();
  db.prepare(
    'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
  ).run(user.id, refreshHash, expiresAt);

  return { token: accessToken, refresh_token: rawRefresh };
}

function getUserPayload(db, userId) {
  const user = db
    .prepare(
      'SELECT id, name, email, phone, role, city, latitude, longitude, created_at FROM users WHERE id = ?',
    )
    .get(userId);
  if (!user) return null;
  const interests = db
    .prepare(
      `SELECT c.id, c.name, c.icon FROM user_interests ui
       JOIN categories c ON c.id = ui.category_id
       WHERE ui.user_id = ?`,
    )
    .all(userId);
  let merchant = null;
  if (user.role === 'merchant') {
    merchant = db
      .prepare('SELECT id, business_name, status FROM merchants WHERE owner_user_id = ?')
      .get(userId);
  }
  return { ...user, interests, merchant };
}

function permanentlyDeleteUser(tx, userId) {
  const ownedMerchant = tx
    .prepare('SELECT id FROM merchants WHERE owner_user_id = ?')
    .get(userId);
  if (ownedMerchant) {
    tx.prepare('DELETE FROM redemptions WHERE merchant_id = ?').run(ownedMerchant.id);
  }
  tx.prepare('DELETE FROM redemptions WHERE user_id = ? OR staff_user_id = ?').run(
    userId,
    userId,
  );
  tx.prepare('DELETE FROM users WHERE id = ?').run(userId);
}

router.post('/register', (req, res) => {
  const { name, email, phone, password, role = 'customer', city = 'Bengaluru' } = req.body || {};
  if (!name || !email || !phone || !password) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Name, email, phone, and password are required',
    });
  }
  const normalizedRole = role === 'merchant' ? 'merchant' : 'customer';
  const normalizedEmail = String(email).trim().toLowerCase();
  const db = getDb();

  const existing = db
    .prepare('SELECT id, is_active FROM users WHERE email = ?')
    .get(normalizedEmail);
  if (existing && existing.is_active) {
    return res.status(409).json({
      success: 0,
      status: 'error',
      message: 'An account with this email already exists',
    });
  }

  const passwordHash = bcrypt.hashSync(String(password), 10);
  const userId = withTransaction(tx => {
    if (existing && !existing.is_active) {
      permanentlyDeleteUser(tx, existing.id);
    }
    const info = tx
      .prepare(
        'INSERT INTO users (name, email, phone, password_hash, role, city) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run(
        String(name).trim(),
        normalizedEmail,
        String(phone).trim(),
        passwordHash,
        normalizedRole,
        city,
      );
    return Number(info.lastInsertRowid);
  }, db);

  const user = getUserPayload(db, userId);
  const tokens = issueTokens(db, user);
  recordAuditLog(db, userId, 'USER_REGISTER', 'user', userId, { role: normalizedRole });

  return res.status(201).json({
    success: 1,
    status: 'success',
    message: 'Account registered successfully',
    data: {
      ...tokens,
      user,
    },
  });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Email and password are required',
    });
  }
  const db = getDb();
  const userRow = db
    .prepare('SELECT * FROM users WHERE email = ?')
    .get(String(email).trim().toLowerCase());

  if (!userRow || !userRow.is_active || !bcrypt.compareSync(String(password), userRow.password_hash)) {
    return res.status(401).json({
      success: 0,
      status: 'error',
      message: 'Invalid email or password',
    });
  }

  const user = getUserPayload(db, userRow.id);
  const tokens = issueTokens(db, user);
  recordAuditLog(db, user.id, 'USER_LOGIN', 'user', user.id);

  return res.json({
    success: 1,
    status: 'success',
    message: 'Login successful',
    data: {
      ...tokens,
      user,
    },
  });
});

router.post('/refresh', (req, res) => {
  const { refresh_token } = req.body || {};
  if (!refresh_token) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Refresh token is required',
    });
  }
  const db = getDb();
  const tokenHash = sha256(refresh_token);
  const row = db
    .prepare('SELECT * FROM refresh_tokens WHERE token_hash = ? AND revoked = 0')
    .get(tokenHash);

  if (!row || new Date(row.expires_at).getTime() < Date.now()) {
    return res.status(401).json({
      success: 0,
      status: 'Token is Expired',
      message: 'Refresh token invalid or expired',
    });
  }

  db.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE id = ?').run(row.id);
  const user = getUserPayload(db, row.user_id);
  if (!user) {
    return res.status(401).json({
      success: 0,
      status: 'Token is Expired',
      message: 'User not found',
    });
  }
  const tokens = issueTokens(db, user);
  return res.json({
    success: 1,
    status: 'success',
    data: { ...tokens, user },
  });
});

router.post('/logout', authenticate, (req, res) => {
  const db = getDb();
  db.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE user_id = ?').run(req.user.id);
  return res.json({
    success: 1,
    status: 'success',
    message: 'Logged out successfully',
  });
});

router.get('/profile', authenticate, (req, res) => {
  const db = getDb();
  const user = getUserPayload(db, req.user.id);
  return res.json({
    success: 1,
    status: 'success',
    data: user,
  });
});

router.put('/profile', authenticate, (req, res) => {
  const { name, phone, city } = req.body || {};
  const db = getDb();
  db.prepare(
    `UPDATE users SET
      name = COALESCE(?, name),
      phone = COALESCE(?, phone),
      city = COALESCE(?, city)
     WHERE id = ?`,
  ).run(name || null, phone || null, city || null, req.user.id);

  const user = getUserPayload(db, req.user.id);
  return res.json({
    success: 1,
    status: 'success',
    message: 'Profile updated',
    data: user,
  });
});

router.post('/interests', authenticate, (req, res) => {
  const { category_ids = [] } = req.body || {};
  const db = getDb();
  db.prepare('DELETE FROM user_interests WHERE user_id = ?').run(req.user.id);
  const insert = db.prepare(
    'INSERT OR IGNORE INTO user_interests (user_id, category_id) VALUES (?, ?)',
  );
  for (const catId of category_ids) {
    insert.run(req.user.id, Number(catId));
  }
  const interests = db
    .prepare(
      `SELECT c.id, c.name, c.icon FROM user_interests ui
       JOIN categories c ON c.id = ui.category_id
       WHERE ui.user_id = ?`,
    )
    .all(req.user.id);

  return res.json({
    success: 1,
    status: 'success',
    data: interests,
  });
});

router.post('/delete-account', authenticate, (req, res) => {
  const db = getDb();
  const userId = req.user.id;
  withTransaction(tx => {
    permanentlyDeleteUser(tx, userId);
    recordAuditLog(tx, null, 'USER_DELETED', 'user', userId);
  }, db);

  return res.json({
    success: 1,
    status: 'success',
    message: 'Account permanently deleted',
  });
});

module.exports = router;
