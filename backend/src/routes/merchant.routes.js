const express = require('express');
const { getDb, withTransaction } = require('../db/connection');
const { authenticate, requireRole } = require('../middleware/auth');
const { sha256 } = require('../utils/crypto');
const { recordAuditLog } = require('../utils/audit');

const router = express.Router();

function resolveMerchantForActor(db, userId) {
  const owned = db
    .prepare('SELECT *, 1 AS is_owner, 1 AS can_scan_qr, 1 AS can_manage_campaigns FROM merchants WHERE owner_user_id = ?')
    .get(userId);
  if (owned) return owned;

  const staffRow = db
    .prepare(
      `SELECT m.*, 0 AS is_owner, ms.can_scan_qr, ms.can_manage_campaigns
       FROM merchant_staff ms
       JOIN merchants m ON m.id = ms.merchant_id
       WHERE ms.user_id = ? AND ms.is_active = 1`,
    )
    .get(userId);
  return staffRow || null;
}

router.post('/register', authenticate, (req, res) => {
  const {
    business_name,
    category_id = 1,
    description = '',
    address,
    city = 'Bengaluru',
    latitude = 12.9716,
    longitude = 77.5946,
    contact_number,
    email,
    verification_info = '',
    images = [],
  } = req.body || {};

  if (!business_name || !address || !contact_number || !email) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Business name, address, contact number, and email are required',
    });
  }

  const validImages = Array.isArray(images)
    ? images.filter(img => typeof img === 'string' && img.trim().length > 0)
    : [];
  if (validImages.length < 2) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Please upload at least 2 business images to create your merchant account',
    });
  }

  const db = getDb();
  const existing = db
    .prepare('SELECT id FROM merchants WHERE owner_user_id = ?')
    .get(req.user.id);

  if (existing) {
    return res.status(409).json({
      success: 0,
      status: 'error',
      message: 'Merchant profile already exists for this account',
    });
  }

  db.prepare("UPDATE users SET role = 'merchant' WHERE id = ? AND role = 'customer'").run(
    req.user.id,
  );

  const info = db
    .prepare(
      `INSERT INTO merchants (
        owner_user_id, business_name, category_id, description, address, city,
        latitude, longitude, contact_number, email, verification_info, images_json, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
    )
    .run(
      req.user.id,
      String(business_name).trim(),
      Number(category_id),
      String(description).trim(),
      String(address).trim(),
      String(city).trim(),
      Number(latitude),
      Number(longitude),
      String(contact_number).trim(),
      String(email).trim().toLowerCase(),
      String(verification_info).trim(),
      JSON.stringify(validImages),
    );

  const merchantId = Number(info.lastInsertRowid);
  recordAuditLog(db, req.user.id, 'MERCHANT_REGISTERED', 'merchant', merchantId);

  const created = db.prepare('SELECT * FROM merchants WHERE id = ?').get(merchantId);
  return res.status(201).json({
    success: 1,
    status: 'success',
    message: 'Merchant application submitted',
    data: created,
  });
});

router.get('/dashboard', authenticate, requireRole('merchant', 'admin'), (req, res) => {
  const db = getDb();
  const merchant = resolveMerchantForActor(db, req.user.id);
  if (!merchant) {
    return res.status(404).json({
      success: 0,
      status: 'error',
      message: 'Merchant profile not found',
    });
  }

  const offerViews = db
    .prepare('SELECT COALESCE(SUM(views_count), 0) AS total_views FROM offers WHERE merchant_id = ?')
    .get(merchant.id).total_views;

  const campaignStats = db
    .prepare(
      `SELECT COALESCE(SUM(issued_count), 0) AS total_issued,
              SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_campaigns
       FROM coupon_campaigns WHERE merchant_id = ?`,
    )
    .get(merchant.id);

  const redemptionStats = db
    .prepare(
      `SELECT COUNT(*) AS total_redeemed,
              COALESCE(SUM(actual_discount), 0) AS total_discount_given
       FROM redemptions WHERE merchant_id = ?`,
    )
    .get(merchant.id);

  const totalIssued = Number(campaignStats.total_issued || 0);
  const totalRedeemed = Number(redemptionStats.total_redeemed || 0);
  const redemptionRate =
    totalIssued > 0 ? Math.round((totalRedeemed / totalIssued) * 1000) / 10 : 0;

  const recentActivity = db
    .prepare(
      `SELECT r.id, r.purchase_amount, r.actual_discount, r.redeemed_at,
              u.name AS customer_name, cc.title AS campaign_title, uc.coupon_code
       FROM redemptions r
       JOIN users u ON u.id = r.user_id
       JOIN coupon_campaigns cc ON cc.id = r.campaign_id
       JOIN user_coupons uc ON uc.id = r.coupon_id
       WHERE r.merchant_id = ?
       ORDER BY r.redeemed_at DESC
       LIMIT 10`,
    )
    .all(merchant.id);

  return res.json({
    success: 1,
    status: 'success',
    data: {
      merchant,
      analytics: {
        total_views: Number(offerViews || 0),
        total_issued: totalIssued,
        total_redeemed: totalRedeemed,
        redemption_rate: redemptionRate,
        active_campaigns: Number(campaignStats.active_campaigns || 0),
        total_discount_given: Number(redemptionStats.total_discount_given || 0),
      },
      recent_activity: recentActivity,
    },
  });
});

router.put('/profile', authenticate, requireRole('merchant'), (req, res) => {
  const db = getDb();
  const merchant = resolveMerchantForActor(db, req.user.id);
  if (!merchant || !merchant.is_owner) {
    return res.status(403).json({
      success: 0,
      status: 'error',
      message: 'Only merchant owners can update business profile',
    });
  }
  const { business_name, description, address, contact_number, city } = req.body || {};
  db.prepare(
    `UPDATE merchants SET
      business_name = COALESCE(?, business_name),
      description = COALESCE(?, description),
      address = COALESCE(?, address),
      contact_number = COALESCE(?, contact_number),
      city = COALESCE(?, city),
      updated_at = datetime('now')
     WHERE id = ?`,
  ).run(
    business_name || null,
    description || null,
    address || null,
    contact_number || null,
    city || null,
    merchant.id,
  );
  const updated = db.prepare('SELECT * FROM merchants WHERE id = ?').get(merchant.id);
  return res.json({ success: 1, status: 'success', data: updated });
});

router.get('/campaigns', authenticate, requireRole('merchant'), (req, res) => {
  const db = getDb();
  const merchant = resolveMerchantForActor(db, req.user.id);
  if (!merchant) {
    return res.status(404).json({ success: 0, status: 'error', message: 'Merchant not found' });
  }
  const rows = db
    .prepare(
      `SELECT cc.*, o.terms, o.views_count, o.image_url,
              (SELECT COUNT(*) FROM redemptions r WHERE r.campaign_id = cc.id) AS redeemed_count
       FROM coupon_campaigns cc
       LEFT JOIN offers o ON o.id = cc.offer_id
       WHERE cc.merchant_id = ?
       ORDER BY cc.created_at DESC`,
    )
    .all(merchant.id);

  return res.json({ success: 1, status: 'success', data: rows });
});

router.post('/campaigns', authenticate, requireRole('merchant'), (req, res) => {
  const db = getDb();
  const merchant = resolveMerchantForActor(db, req.user.id);
  if (!merchant) {
    return res.status(404).json({ success: 0, status: 'error', message: 'Merchant not found' });
  }
  if (merchant.status !== 'approved') {
    return res.status(403).json({
      success: 0,
      status: 'error',
      message: `Merchant account is ${merchant.status}. Only approved merchants can publish campaigns.`,
    });
  }
  if (!merchant.can_manage_campaigns) {
    return res.status(403).json({
      success: 0,
      status: 'error',
      message: 'Staff member does not have campaign management permission',
    });
  }

  const {
    title,
    description = '',
    terms = '',
    discount_type,
    discount_value,
    min_purchase = 0,
    max_discount = null,
    total_limit,
    per_user_limit = 1,
    valid_from,
    valid_until,
    is_featured = 0,
    image_url = '',
  } = req.body || {};

  if (!title || !discount_type || !discount_value || !total_limit || !valid_from || !valid_until) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Missing required campaign fields',
    });
  }
  if (Number(discount_value) <= 0 || Number(total_limit) <= 0 || Number(per_user_limit) < 1) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Invalid numeric configuration for discount or limits',
    });
  }
  if (discount_type === 'percentage' && Number(discount_value) > 100) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Percentage discount cannot exceed 100%',
    });
  }
  if (new Date(valid_until).getTime() <= new Date(valid_from).getTime()) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'valid_until must be after valid_from',
    });
  }

  const result = withTransaction(tx => {
    const offerRes = tx
      .prepare(
        `INSERT INTO offers (merchant_id, category_id, title, description, terms, image_url, is_featured, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'active')`,
      )
      .run(
        merchant.id,
        merchant.category_id,
        String(title).trim(),
        String(description).trim(),
        String(terms).trim(),
        String(image_url || '').trim(),
        is_featured ? 1 : 0,
      );
    const offerId = Number(offerRes.lastInsertRowid);

    const campRes = tx
      .prepare(
        `INSERT INTO coupon_campaigns (
          merchant_id, offer_id, title, description, discount_type, discount_value,
          min_purchase, max_discount, total_limit, per_user_limit, valid_from, valid_until, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
      )
      .run(
        merchant.id,
        offerId,
        String(title).trim(),
        String(description).trim(),
        discount_type,
        Number(discount_value),
        Number(min_purchase || 0),
        max_discount !== null && max_discount !== '' ? Number(max_discount) : null,
        Number(total_limit),
        Number(per_user_limit || 1),
        valid_from,
        valid_until,
      );

    const campId = Number(campRes.lastInsertRowid);
    recordAuditLog(tx, req.user.id, 'CAMPAIGN_CREATED', 'coupon_campaign', campId);
    return tx.prepare('SELECT * FROM coupon_campaigns WHERE id = ?').get(campId);
  }, db);

  return res.status(201).json({
    success: 1,
    status: 'success',
    message: 'Campaign published',
    data: result,
  });
});

router.put('/campaigns/:id', authenticate, requireRole('merchant'), (req, res) => {
  const db = getDb();
  const merchant = resolveMerchantForActor(db, req.user.id);
  if (!merchant || merchant.status !== 'approved') {
    return res.status(403).json({
      success: 0,
      status: 'error',
      message: 'Approved merchant required',
    });
  }
  const existing = db
    .prepare('SELECT * FROM coupon_campaigns WHERE id = ? AND merchant_id = ?')
    .get(req.params.id, merchant.id);
  if (!existing) {
    return res.status(404).json({ success: 0, status: 'error', message: 'Campaign not found' });
  }

  const {
    title,
    description,
    terms,
    image_url,
    discount_type,
    discount_value,
    min_purchase,
    max_discount,
    total_limit,
    per_user_limit,
    valid_from,
    valid_until,
  } = req.body || {};

  if (total_limit !== undefined && Number(total_limit) < existing.issued_count) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: `Total limit cannot be less than already issued coupons (${existing.issued_count})`,
    });
  }

  db.prepare(
    `UPDATE coupon_campaigns SET
      title = COALESCE(?, title),
      description = COALESCE(?, description),
      discount_type = COALESCE(?, discount_type),
      discount_value = COALESCE(?, discount_value),
      min_purchase = COALESCE(?, min_purchase),
      max_discount = COALESCE(?, max_discount),
      total_limit = COALESCE(?, total_limit),
      per_user_limit = COALESCE(?, per_user_limit),
      valid_from = COALESCE(?, valid_from),
      valid_until = COALESCE(?, valid_until)
     WHERE id = ?`,
  ).run(
    title || null,
    description !== undefined ? description : null,
    discount_type || null,
    discount_value !== undefined ? Number(discount_value) : null,
    min_purchase !== undefined ? Number(min_purchase) : null,
    max_discount !== undefined ? (max_discount === null ? null : Number(max_discount)) : null,
    total_limit !== undefined ? Number(total_limit) : null,
    per_user_limit !== undefined ? Number(per_user_limit) : null,
    valid_from || null,
    valid_until || null,
    existing.id,
  );

  if (existing.offer_id) {
    db.prepare(
      `UPDATE offers SET
        title = COALESCE(?, title),
        description = COALESCE(?, description),
        terms = COALESCE(?, terms),
        image_url = COALESCE(?, image_url)
       WHERE id = ?`,
    ).run(
      title || null,
      description !== undefined ? description : null,
      terms !== undefined ? terms : null,
      image_url !== undefined ? image_url : null,
      existing.offer_id,
    );
  }

  const updated = db.prepare('SELECT * FROM coupon_campaigns WHERE id = ?').get(existing.id);
  return res.json({ success: 1, status: 'success', message: 'Campaign updated', data: updated });
});

router.post('/campaigns/toggle-status', authenticate, requireRole('merchant'), (req, res) => {
  const { campaign_id, status } = req.body || {};
  if (!['active', 'paused'].includes(status)) {
    return res.status(400).json({ success: 0, status: 'error', message: 'Invalid status' });
  }
  const db = getDb();
  const merchant = resolveMerchantForActor(db, req.user.id);
  if (!merchant || merchant.status !== 'approved') {
    return res.status(403).json({ success: 0, status: 'error', message: 'Approved merchant required' });
  }
  const camp = db
    .prepare('SELECT * FROM coupon_campaigns WHERE id = ? AND merchant_id = ?')
    .get(campaign_id, merchant.id);
  if (!camp) {
    return res.status(404).json({ success: 0, status: 'error', message: 'Campaign not found' });
  }

  db.prepare('UPDATE coupon_campaigns SET status = ? WHERE id = ?').run(status, camp.id);
  if (camp.offer_id) {
    db.prepare('UPDATE offers SET status = ? WHERE id = ?').run(status, camp.offer_id);
  }

  return res.json({ success: 1, status: 'success', message: `Campaign ${status}` });
});

function validateCouponForMerchant(db, qrToken, actorUserId) {
  if (!qrToken) {
    const err = new Error('QR token is required');
    err.statusCode = 400;
    throw err;
  }

  const merchant = resolveMerchantForActor(db, actorUserId);
  if (!merchant) {
    const err = new Error('Unauthorized: Not a registered merchant or staff member');
    err.statusCode = 403;
    throw err;
  }
  if (!merchant.can_scan_qr) {
    const err = new Error('Unauthorized staff: QR scanning permission disabled');
    err.statusCode = 403;
    throw err;
  }
  if (merchant.status !== 'approved') {
    const err = new Error(`Merchant account is ${merchant.status}`);
    err.statusCode = 403;
    throw err;
  }

  const rawInput = String(qrToken).trim();
  const tokenHash = sha256(rawInput);
  const coupon = db
    .prepare(
      `SELECT uc.*, cc.title AS campaign_title, cc.discount_type, cc.discount_value,
              cc.min_purchase, cc.max_discount, cc.status AS campaign_status,
              cc.merchant_id, u.name AS customer_name, u.phone AS customer_phone
       FROM user_coupons uc
       JOIN coupon_campaigns cc ON cc.id = uc.campaign_id
       JOIN users u ON u.id = uc.user_id
       WHERE uc.token_hash = ? OR UPPER(uc.coupon_code) = UPPER(?)`,
    )
    .get(tokenHash, rawInput);

  if (!coupon) {
    const err = new Error('Invalid QR code: coupon not found');
    err.statusCode = 404;
    throw err;
  }
  if (coupon.merchant_id !== merchant.id) {
    const err = new Error('Wrong merchant: this coupon belongs to another business');
    err.statusCode = 403;
    throw err;
  }
  if (coupon.status === 'redeemed') {
    const err = new Error('Coupon has already been redeemed');
    err.statusCode = 409;
    throw err;
  }
  if (coupon.status === 'expired' || new Date(coupon.expires_at).getTime() < Date.now()) {
    const err = new Error('Coupon has expired');
    err.statusCode = 400;
    throw err;
  }
  if (coupon.campaign_status !== 'active') {
    const err = new Error(`Campaign is ${coupon.campaign_status} and cannot be redeemed`);
    err.statusCode = 400;
    throw err;
  }

  return { coupon, merchant };
}

router.post('/redemptions/validate', authenticate, requireRole('merchant'), (req, res) => {
  const { qr_token } = req.body || {};
  const db = getDb();
  try {
    const { coupon } = validateCouponForMerchant(db, qr_token, req.user.id);
    return res.json({
      success: 1,
      status: 'success',
      message: 'Coupon is valid for redemption',
      data: {
        coupon_id: coupon.id,
        coupon_code: coupon.coupon_code,
        qr_token,
        campaign_title: coupon.campaign_title,
        customer_name: coupon.customer_name,
        customer_phone: coupon.customer_phone,
        discount_type: coupon.discount_type,
        discount_value: coupon.discount_value,
        min_purchase: coupon.min_purchase,
        max_discount: coupon.max_discount,
        expires_at: coupon.expires_at,
      },
    });
  } catch (err) {
    return res.status(err.statusCode || 400).json({
      success: 0,
      status: 'error',
      message: err.message,
    });
  }
});

router.post('/redemptions/confirm', authenticate, requireRole('merchant'), (req, res) => {
  const { qr_token, purchase_amount } = req.body || {};
  const amount = Number(purchase_amount);
  if (Number.isNaN(amount) || amount <= 0) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Valid purchase_amount is required',
    });
  }

  const db = getDb();
  try {
    const redemption = withTransaction(tx => {
      const { coupon, merchant } = validateCouponForMerchant(tx, qr_token, req.user.id);

      if (amount < Number(coupon.min_purchase || 0)) {
        const err = new Error(
          `Minimum purchase amount of ₹${coupon.min_purchase} is required`,
        );
        err.statusCode = 400;
        throw err;
      }

      let actualDiscount = 0;
      if (coupon.discount_type === 'percentage') {
        actualDiscount = (amount * Number(coupon.discount_value)) / 100;
        if (coupon.max_discount !== null && coupon.max_discount !== undefined) {
          actualDiscount = Math.min(actualDiscount, Number(coupon.max_discount));
        }
      } else {
        actualDiscount = Math.min(Number(coupon.discount_value), amount);
      }
      actualDiscount = Math.round(actualDiscount * 100) / 100;

      // Atomic conditional update to prevent double redemption
      const updateCoupon = tx
        .prepare(
          "UPDATE user_coupons SET status = 'redeemed' WHERE id = ? AND status = 'active'",
        )
        .run(coupon.id);

      if (updateCoupon.changes !== 1) {
        const err = new Error('Coupon has already been redeemed');
        err.statusCode = 409;
        throw err;
      }

      const redRes = tx
        .prepare(
          `INSERT INTO redemptions (
            coupon_id, campaign_id, merchant_id, user_id, staff_user_id, purchase_amount, actual_discount
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          coupon.id,
          coupon.campaign_id,
          merchant.id,
          coupon.user_id,
          req.user.id,
          amount,
          actualDiscount,
        );

      const redemptionId = Number(redRes.lastInsertRowid);

      tx.prepare(
        'INSERT INTO notifications (user_id, title, body, type) VALUES (?, ?, ?, ?)',
      ).run(
        coupon.user_id,
        'Coupon Redeemed!',
        `You saved ₹${actualDiscount} at ${merchant.business_name}.`,
        'redemption',
      );

      recordAuditLog(tx, req.user.id, 'COUPON_REDEEMED', 'redemption', redemptionId, {
        coupon_id: coupon.id,
        actual_discount: actualDiscount,
      });

      return tx.prepare('SELECT * FROM redemptions WHERE id = ?').get(redemptionId);
    }, db);

    return res.json({
      success: 1,
      status: 'success',
      message: `Redemption confirmed! Discount applied: ₹${redemption.actual_discount}`,
      data: redemption,
    });
  } catch (err) {
    return res.status(err.statusCode || 400).json({
      success: 0,
      status: 'error',
      message: err.message || 'Redemption failed',
    });
  }
});

router.get('/staff', authenticate, requireRole('merchant'), (req, res) => {
  const db = getDb();
  const merchant = resolveMerchantForActor(db, req.user.id);
  if (!merchant) {
    return res.status(404).json({ success: 0, status: 'error', message: 'Merchant not found' });
  }
  const staff = db
    .prepare(
      `SELECT ms.*, u.email, u.phone
       FROM merchant_staff ms
       JOIN users u ON u.id = ms.user_id
       WHERE ms.merchant_id = ?
       ORDER BY ms.created_at DESC`,
    )
    .all(merchant.id);
  return res.json({ success: 1, status: 'success', data: staff });
});

router.post('/staff', authenticate, requireRole('merchant'), (req, res) => {
  const db = getDb();
  const merchant = resolveMerchantForActor(db, req.user.id);
  if (!merchant || !merchant.is_owner) {
    return res.status(403).json({
      success: 0,
      status: 'error',
      message: 'Only merchant owners can add staff',
    });
  }
  const { email, staff_name, role_title = 'Cashier', can_scan_qr = 1, can_manage_campaigns = 0 } =
    req.body || {};
  if (!email || !staff_name) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Staff email and name are required',
    });
  }
  const staffUser = db
    .prepare('SELECT id, role FROM users WHERE email = ?')
    .get(String(email).trim().toLowerCase());
  if (!staffUser) {
    return res.status(404).json({
      success: 0,
      status: 'error',
      message: 'No registered user found with that email',
    });
  }
  db.prepare("UPDATE users SET role = 'merchant' WHERE id = ? AND role = 'customer'").run(
    staffUser.id,
  );
  db.prepare(
    `INSERT OR REPLACE INTO merchant_staff (
      merchant_id, user_id, staff_name, role_title, can_scan_qr, can_manage_campaigns, is_active
    ) VALUES (?, ?, ?, ?, ?, ?, 1)`,
  ).run(
    merchant.id,
    staffUser.id,
    String(staff_name).trim(),
    role_title,
    can_scan_qr ? 1 : 0,
    can_manage_campaigns ? 1 : 0,
  );
  return res.status(201).json({ success: 1, status: 'success', message: 'Staff added' });
});

module.exports = router;
