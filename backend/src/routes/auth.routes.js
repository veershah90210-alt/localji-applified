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
      'SELECT id, name, email, phone, role, city, address, bio, avatar_url, latitude, longitude, created_at FROM users WHERE id = ? AND is_active = 1',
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
  const couponClaimed = db
    .prepare('SELECT COUNT(*) AS cnt FROM user_coupons WHERE user_id = ?')
    .get(userId);
  const redemptionStats = db
    .prepare(
      'SELECT COUNT(*) AS cnt, COALESCE(SUM(actual_discount), 0) AS total_saved FROM redemptions WHERE user_id = ?',
    )
    .get(userId);
  const followedCount = db
    .prepare('SELECT COUNT(*) AS cnt FROM followed_merchants WHERE user_id = ?')
    .get(userId);
  const favCount = db
    .prepare('SELECT COUNT(*) AS cnt FROM favorite_offers WHERE user_id = ?')
    .get(userId);
  const reviewsCount = db
    .prepare('SELECT COUNT(*) AS cnt FROM reviews WHERE user_id = ?')
    .get(userId);
  let merchant = null;
  if (user.role === 'merchant') {
    const owned = db
      .prepare('SELECT id, business_name, status FROM merchants WHERE owner_user_id = ?')
      .get(userId);
    if (owned) {
      merchant = {
        ...owned,
        is_owner: 1,
        role_tier: 'owner',
        role_title: 'Owner',
        can_scan_qr: 1,
        can_manage_campaigns: 1,
      };
    } else {
      const staffRow = db
        .prepare(
          `SELECT m.id, m.business_name, m.status, 0 AS is_owner,
                  ms.role_tier, ms.role_title, ms.can_scan_qr,
                  CASE WHEN ms.role_tier = 'manager' AND ms.can_manage_campaigns = 1 THEN 1 ELSE 0 END AS can_manage_campaigns
           FROM merchant_staff ms
           JOIN merchants m ON m.id = ms.merchant_id
           WHERE ms.user_id = ? AND ms.is_active = 1 AND ms.status = 'accepted'`,
        )
        .get(userId);
      if (staffRow) {
        merchant = staffRow;
      }
    }
  }
  const pendingInvites = db
    .prepare("SELECT COUNT(*) AS cnt FROM merchant_staff WHERE user_id = ? AND status = 'pending'")
    .get(userId);
  return {
    ...user,
    interests,
    merchant,
    pending_invitations_count: Number(pendingInvites?.cnt || 0),
    stats: {
      coupons_claimed: Number(couponClaimed?.cnt || 0),
      coupons_redeemed: Number(redemptionStats?.cnt || 0),
      total_saved: Number(redemptionStats?.total_saved || 0),
      followed_merchants: Number(followedCount?.cnt || 0),
      favorite_offers: Number(favCount?.cnt || 0),
      reviews_written: Number(reviewsCount?.cnt || 0),
    },
  };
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

function isStrongPassword(password) {
  const str = String(password || '').trim();
  return str.length >= 6 && /\d/.test(str) && /[^A-Za-z0-9\s]/.test(str);
}

router.post('/register', (req, res) => {
  const {
    name,
    email,
    phone,
    password,
    role = 'customer',
    city = '',
    latitude = null,
    longitude = null,
  } = req.body || {};
  if (!name || !email || !phone || !password) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Name, email, phone, and password are required',
    });
  }
  if (!isStrongPassword(password)) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Password must be at least 6 characters and include at least 1 number and 1 symbol',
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

  const passwordHash = bcrypt.hashSync(String(password).trim(), 10);
  const userId = withTransaction(tx => {
    if (existing && !existing.is_active) {
      permanentlyDeleteUser(tx, existing.id);
    }
    const info = tx
      .prepare(
        'INSERT INTO users (name, email, phone, password_hash, role, city, latitude, longitude) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .run(
        String(name).trim(),
        normalizedEmail,
        String(phone).trim(),
        passwordHash,
        normalizedRole,
        String(city || 'Bengaluru').trim(),
        Number.isFinite(Number(latitude)) ? Number(latitude) : 12.9716,
        Number.isFinite(Number(longitude)) ? Number(longitude) : 77.5946,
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

  if (!userRow || !userRow.is_active || !bcrypt.compareSync(String(password).trim(), userRow.password_hash)) {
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
  try {
    const result = withTransaction(tx => {
      const row = tx
        .prepare('SELECT * FROM refresh_tokens WHERE token_hash = ? AND revoked = 0')
        .get(tokenHash);

      if (!row || new Date(row.expires_at).getTime() < Date.now()) {
        const err = new Error('Refresh token invalid or expired');
        err.statusCode = 401;
        throw err;
      }

      const upd = tx
        .prepare('UPDATE refresh_tokens SET revoked = 1 WHERE id = ? AND revoked = 0')
        .run(row.id);
      if (upd.changes !== 1) {
        const err = new Error('Refresh token invalid or expired');
        err.statusCode = 401;
        throw err;
      }

      const user = getUserPayload(tx, row.user_id);
      if (!user) {
        const err = new Error('User not found or inactive');
        err.statusCode = 401;
        throw err;
      }
      const tokens = issueTokens(tx, user);
      return { ...tokens, user };
    }, db);

    return res.json({
      success: 1,
      status: 'success',
      data: result,
    });
  } catch (err) {
    return res.status(err.statusCode || 401).json({
      success: 0,
      status: 'Token is Expired',
      message: err.message,
    });
  }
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
  const { name, phone, city, address, bio, avatar_url } = req.body || {};
  const db = getDb();
  const current = db.prepare('SELECT name, phone, city, address, bio, avatar_url FROM users WHERE id = ?').get(req.user.id);
  if (!current) {
    return res.status(404).json({ success: 0, status: 'error', message: 'User not found' });
  }
  db.prepare(
    `UPDATE users SET
      name = ?,
      phone = ?,
      city = ?,
      address = ?,
      bio = ?,
      avatar_url = ?
     WHERE id = ?`,
  ).run(
    name !== undefined && String(name).trim() ? String(name).trim() : current.name,
    phone !== undefined && String(phone).trim() ? String(phone).trim() : current.phone,
    city !== undefined && String(city).trim() ? String(city).trim() : current.city,
    address !== undefined ? String(address).trim() : current.address,
    bio !== undefined ? String(bio).trim() : current.bio,
    avatar_url !== undefined ? String(avatar_url).trim() : current.avatar_url,
    req.user.id,
  );

  const user = getUserPayload(db, req.user.id);
  return res.json({
    success: 1,
    status: 'success',
    message: 'Profile updated',
    data: user,
  });
});

router.post('/change-password', authenticate, (req, res) => {
  const { current_password, new_password } = req.body || {};
  if (!current_password || !new_password) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Current password and new password are required',
    });
  }
  const trimmedCurrent = String(current_password).trim();
  const trimmedNew = String(new_password).trim();
  if (!isStrongPassword(trimmedNew)) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'New password must be at least 6 characters and include at least 1 number and 1 symbol',
    });
  }
  if (trimmedNew === trimmedCurrent) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'New password must be different from your current password',
    });
  }
  const db = getDb();
  const userRow = db
    .prepare('SELECT id, password_hash, is_active FROM users WHERE id = ?')
    .get(req.user.id);
  if (!userRow || !userRow.is_active) {
    return res.status(404).json({
      success: 0,
      status: 'error',
      message: 'Account not found',
    });
  }
  if (!bcrypt.compareSync(trimmedCurrent, userRow.password_hash)) {
    return res.status(401).json({
      success: 0,
      status: 'error',
      message: 'Current password is incorrect',
    });
  }
  const newHash = bcrypt.hashSync(trimmedNew, 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(newHash, req.user.id);
  recordAuditLog(db, req.user.id, 'USER_PASSWORD_CHANGED', 'user', req.user.id);

  return res.json({
    success: 1,
    status: 'success',
    message: 'Password updated successfully',
  });
});

router.post('/interests', authenticate, (req, res) => {
  const { category_ids = [] } = req.body || {};
  if (!Array.isArray(category_ids)) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'category_ids must be an array',
    });
  }
  const normalizedIds = [...new Set(category_ids.map(id => Number(id)))];
  if (normalizedIds.some(id => !Number.isInteger(id) || id <= 0)) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'All category_ids must be valid positive integers',
    });
  }

  const db = getDb();
  if (normalizedIds.length > 0) {
    const placeholders = normalizedIds.map(() => '?').join(', ');
    const found = db
      .prepare(`SELECT id FROM categories WHERE id IN (${placeholders}) AND is_active = 1`)
      .all(...normalizedIds);
    if (found.length !== normalizedIds.length) {
      return res.status(400).json({
        success: 0,
        status: 'error',
        message: 'One or more selected categories do not exist',
      });
    }
  }

  withTransaction(tx => {
    tx.prepare('DELETE FROM user_interests WHERE user_id = ?').run(req.user.id);
    const insert = tx.prepare(
      'INSERT OR IGNORE INTO user_interests (user_id, category_id) VALUES (?, ?)',
    );
    for (const catId of normalizedIds) {
      insert.run(req.user.id, catId);
    }
  }, db);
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
