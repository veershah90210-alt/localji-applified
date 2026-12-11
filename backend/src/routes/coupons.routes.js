const express = require('express');
const { getDb, withTransaction } = require('../db/connection');
const { authenticate } = require('../middleware/auth');
const { generateOpaqueQrToken, generateCouponCode, sha256 } = require('../utils/crypto');
const { recordAuditLog } = require('../utils/audit');

const router = express.Router();

function syncExpiredCoupons(db, userId) {
  const nowIso = new Date().toISOString();
  db.prepare(
    `UPDATE user_coupons
     SET status = 'expired'
     WHERE user_id = ? AND status = 'active' AND expires_at < ?`,
  ).run(userId, nowIso);
}

router.post('/coupons/claim', authenticate, (req, res) => {
  const { campaign_id } = req.body || {};
  if (!campaign_id) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'campaign_id is required',
    });
  }

  const db = getDb();

  try {
    const coupon = withTransaction(tx => {
      const campaign = tx
        .prepare(
          `SELECT cc.*, m.status AS merchant_status, m.business_name
           FROM coupon_campaigns cc
           JOIN merchants m ON m.id = cc.merchant_id
           JOIN users u ON u.id = m.owner_user_id
           WHERE cc.id = ? AND u.is_active = 1`,
        )
        .get(campaign_id);

      if (!campaign) {
        const err = new Error('Campaign not found');
        err.statusCode = 404;
        throw err;
      }

      if (campaign.merchant_status !== 'approved') {
        const err = new Error('Merchant is not approved to issue coupons');
        err.statusCode = 403;
        throw err;
      }

      if (campaign.status !== 'active') {
        const err = new Error('This campaign is not currently active');
        err.statusCode = 400;
        throw err;
      }

      const now = Date.now();
      const validFromMs = new Date(campaign.valid_from).getTime();
      const validUntilMs = new Date(campaign.valid_until).getTime();
      if (!Number.isFinite(validFromMs) || validFromMs > now) {
        const err = new Error('Campaign has not started yet');
        err.statusCode = 400;
        throw err;
      }
      if (!Number.isFinite(validUntilMs) || validUntilMs < now) {
        const err = new Error('Campaign has expired');
        err.statusCode = 400;
        throw err;
      }

      const userClaimCount = tx
        .prepare('SELECT COUNT(*) AS cnt FROM user_coupons WHERE campaign_id = ? AND user_id = ?')
        .get(campaign.id, req.user.id).cnt;

      if (userClaimCount >= campaign.per_user_limit) {
        const err = new Error(
          `You have already reached the claim limit (${campaign.per_user_limit}) for this campaign`,
        );
        err.statusCode = 409;
        throw err;
      }

      // Atomic conditional increment
      const updateResult = tx
        .prepare(
          `UPDATE coupon_campaigns
           SET issued_count = issued_count + 1
           WHERE id = ? AND issued_count < total_limit AND status = 'active'`,
        )
        .run(campaign.id);

      if (updateResult.changes !== 1) {
        const err = new Error('All coupons for this campaign have been claimed');
        err.statusCode = 409;
        throw err;
      }

      const qrToken = generateOpaqueQrToken();
      const tokenHash = sha256(qrToken);
      const couponCode = generateCouponCode(campaign.id);

      const insertRes = tx
        .prepare(
          `INSERT INTO user_coupons (
            campaign_id, user_id, coupon_code, token_hash, qr_payload, expires_at, status
          ) VALUES (?, ?, ?, ?, ?, ?, 'active')`,
        )
        .run(
          campaign.id,
          req.user.id,
          couponCode,
          tokenHash,
          qrToken,
          campaign.valid_until,
        );

      const createdId = Number(insertRes.lastInsertRowid);

      tx.prepare(
        'INSERT INTO notifications (user_id, title, body, type) VALUES (?, ?, ?, ?)',
      ).run(
        req.user.id,
        'Coupon Claimed!',
        `You claimed "${campaign.title}" from ${campaign.business_name}.`,
        'coupon',
      );

      recordAuditLog(tx, req.user.id, 'COUPON_CLAIMED', 'user_coupon', createdId, {
        campaign_id: campaign.id,
      });

      return tx
        .prepare(
          `SELECT uc.*, cc.title AS offer_title, cc.discount_type, cc.discount_value,
                  cc.min_purchase, cc.max_discount, m.business_name, m.address
           FROM user_coupons uc
           JOIN coupon_campaigns cc ON cc.id = uc.campaign_id
           JOIN merchants m ON m.id = cc.merchant_id
           WHERE uc.id = ?`,
        )
        .get(createdId);
    }, db);

    return res.status(201).json({
      success: 1,
      status: 'success',
      message: 'Coupon claimed successfully',
      data: coupon,
    });
  } catch (err) {
    const code = err.statusCode || 500;
    return res.status(code).json({
      success: 0,
      status: 'error',
      message: err.message || 'Could not claim coupon',
    });
  }
});

router.get('/coupons/wallet', authenticate, (req, res) => {
  const db = getDb();
  syncExpiredCoupons(db, req.user.id);

  const rows = db
    .prepare(
      `SELECT uc.id, uc.campaign_id, uc.coupon_code, uc.qr_payload, uc.issued_at, uc.expires_at, uc.status,
              cc.title AS offer_title, cc.discount_type, cc.discount_value, cc.min_purchase, cc.max_discount,
              m.id AS merchant_id, m.business_name, m.address,
              r.actual_discount, r.purchase_amount, r.redeemed_at
       FROM user_coupons uc
       JOIN coupon_campaigns cc ON cc.id = uc.campaign_id
       JOIN merchants m ON m.id = cc.merchant_id
       LEFT JOIN redemptions r ON r.coupon_id = uc.id
       WHERE uc.user_id = ?
       ORDER BY uc.issued_at DESC`,
    )
    .all(req.user.id);

  return res.json({
    success: 1,
    status: 'success',
    data: {
      active: rows.filter(r => r.status === 'active'),
      redeemed: rows.filter(r => r.status === 'redeemed'),
      expired: rows.filter(r => r.status === 'expired'),
    },
  });
});

router.get('/coupons/:id', authenticate, (req, res) => {
  const db = getDb();
  syncExpiredCoupons(db, req.user.id);

  const row = db
    .prepare(
      `SELECT uc.id, uc.campaign_id, uc.coupon_code, uc.qr_payload, uc.issued_at, uc.expires_at, uc.status,
              cc.title AS offer_title, cc.description AS offer_description,
              cc.discount_type, cc.discount_value, cc.min_purchase, cc.max_discount,
              m.id AS merchant_id, m.business_name, m.address, m.contact_number,
              r.actual_discount, r.purchase_amount, r.redeemed_at
       FROM user_coupons uc
       JOIN coupon_campaigns cc ON cc.id = uc.campaign_id
       JOIN merchants m ON m.id = cc.merchant_id
       LEFT JOIN redemptions r ON r.coupon_id = uc.id
       WHERE uc.id = ? AND uc.user_id = ?`,
    )
    .get(req.params.id, req.user.id);

  if (!row) {
    return res.status(404).json({
      success: 0,
      status: 'error',
      message: 'Coupon not found',
    });
  }

  return res.json({
    success: 1,
    status: 'success',
    data: row,
  });
});

router.get('/savings', authenticate, (req, res) => {
  const db = getDb();
  const totals = db
    .prepare(
      `SELECT COALESCE(SUM(actual_discount), 0) AS total_saved,
              COUNT(*) AS redeemed_count
       FROM redemptions
       WHERE user_id = ?`,
    )
    .get(req.user.id);

  const history = db
    .prepare(
      `SELECT r.id, r.purchase_amount, r.actual_discount, r.redeemed_at,
              uc.coupon_code, cc.title AS offer_title, m.business_name
       FROM redemptions r
       JOIN user_coupons uc ON uc.id = r.coupon_id
       JOIN coupon_campaigns cc ON cc.id = r.campaign_id
       JOIN merchants m ON m.id = r.merchant_id
       WHERE r.user_id = ?
       ORDER BY r.redeemed_at DESC`,
    )
    .all(req.user.id);

  return res.json({
    success: 1,
    status: 'success',
    data: {
      total_saved: Number(totals.total_saved || 0),
      redeemed_count: Number(totals.redeemed_count || 0),
      recent_savings: history.slice(0, 5),
      history,
    },
  });
});

module.exports = router;
