const express = require('express');
const { getDb, withTransaction } = require('../db/connection');
const { authenticate, requireRole } = require('../middleware/auth');
const { sha256 } = require('../utils/crypto');
const { recordAuditLog } = require('../utils/audit');

const router = express.Router();

function resolveMerchantForActor(db, userId) {
  const owned = db
    .prepare(
      `SELECT *, 1 AS is_owner, 'owner' AS role_tier, 'Owner' AS role_title,
              1 AS can_scan_qr, 1 AS can_manage_campaigns,
              1 AS can_edit_business, 1 AS can_manage_staff
       FROM merchants WHERE owner_user_id = ?`,
    )
    .get(userId);
  if (owned) return owned;

  const staffRow = db
    .prepare(
      `SELECT m.*, 0 AS is_owner, ms.role_tier, ms.role_title,
              ms.can_scan_qr,
              CASE WHEN ms.role_tier = 'manager' AND ms.can_manage_campaigns = 1 THEN 1 ELSE 0 END AS can_manage_campaigns,
              0 AS can_edit_business,
              0 AS can_manage_staff
       FROM merchant_staff ms
       JOIN merchants m ON m.id = ms.merchant_id
       WHERE ms.user_id = ? AND ms.is_active = 1 AND ms.status = 'accepted'`,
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
    landmark = '',
    google_place_id = '',
    address_source = '',
    city = 'Bengaluru',
    latitude = 12.9716,
    longitude = 77.5946,
    contact_number,
    email,
    website = '',
    opening_hours = '',
    highlights = '',
    price_range = '',
    verification_info = '',
    images = [],
  } = req.body || {};

  if (
    !String(business_name || '').trim() ||
    !String(address || '').trim() ||
    !String(contact_number || '').trim() ||
    !String(email || '').trim()
  ) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Business name, address, contact number, and email are required',
    });
  }

  const resolvedSource =
    address_source === 'map_pin' ||
    address_source === 'city_center' ||
    address_source === 'gps'
      ? address_source
      : address_source === 'openstreetmap' ||
        address_source === 'google_maps' ||
        String(google_place_id || '').trim()
      ? 'openstreetmap'
      : 'manual';

  if (address_source === 'manual' && !String(landmark || '').trim()) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Please provide a nearby landmark when entering address manually',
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
  if (req.user.role === 'admin') {
    return res.status(403).json({
      success: 0,
      status: 'error',
      message: 'Admin accounts cannot register a merchant store',
    });
  }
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

  const activeStaff = db
    .prepare(
      "SELECT id FROM merchant_staff WHERE user_id = ? AND is_active = 1 AND status = 'accepted'",
    )
    .get(req.user.id);
  if (activeStaff) {
    return res.status(409).json({
      success: 0,
      status: 'error',
      message: 'Active staff members cannot register a separate merchant business',
    });
  }

  const catExists = db.prepare('SELECT id FROM categories WHERE id = ?').get(Number(category_id));
  if (!catExists) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Selected business category does not exist',
    });
  }

  const parsedLat =
    latitude !== null && latitude !== '' && Number.isFinite(Number(latitude))
      ? Number(latitude)
      : 12.9716;
  const parsedLng =
    longitude !== null && longitude !== '' && Number.isFinite(Number(longitude))
      ? Number(longitude)
      : 77.5946;

  const merchantId = withTransaction(txDb => {
    txDb
      .prepare("UPDATE users SET role = 'merchant' WHERE id = ? AND role = 'customer'")
      .run(req.user.id);

    const info = txDb
      .prepare(
        `INSERT INTO merchants (
          owner_user_id, business_name, category_id, description, address, landmark,
          google_place_id, address_source, city, latitude, longitude, contact_number,
          email, website, opening_hours, highlights, price_range, verification_info,
          images_json, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      )
      .run(
        req.user.id,
        String(business_name).trim(),
        Number(category_id),
        String(description).trim(),
        String(address).trim(),
        String(landmark).trim(),
        String(google_place_id).trim(),
        resolvedSource,
        String(city).trim(),
        parsedLat,
        parsedLng,
        String(contact_number).trim(),
        String(email).trim().toLowerCase(),
        String(website).trim(),
        String(opening_hours).trim(),
        String(highlights).trim(),
        String(price_range).trim(),
        String(verification_info).trim(),
        JSON.stringify(validImages),
      );
    return Number(info.lastInsertRowid);
  }, db);

  recordAuditLog(db, req.user.id, 'MERCHANT_REGISTERED', 'merchant', merchantId);

  const created = resolveMerchantForActor(db, req.user.id);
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
              SUM(CASE WHEN status = 'active' AND valid_from <= strftime('%Y-%m-%dT%H:%M:%fZ', 'now') AND valid_until >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now') THEN 1 ELSE 0 END) AS active_campaigns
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
  const {
    business_name,
    description,
    address,
    landmark,
    google_place_id,
    address_source,
    latitude,
    longitude,
    contact_number,
    city,
    opening_hours,
    website,
    highlights,
    price_range,
    images,
  } = req.body || {};

  let nextImagesJson = merchant.images_json || '[]';
  if (images !== undefined) {
    if (!Array.isArray(images)) {
      return res.status(400).json({
        success: 0,
        status: 'error',
        message: 'Images must be an array',
      });
    }
    const validImages = images
      .filter(img => typeof img === 'string' && img.trim().length > 0)
      .slice(0, 10);
    nextImagesJson = JSON.stringify(validImages);
  }

  db.prepare(
    `UPDATE merchants SET
      business_name = ?,
      description = ?,
      address = ?,
      landmark = ?,
      google_place_id = ?,
      address_source = ?,
      latitude = ?,
      longitude = ?,
      contact_number = ?,
      city = ?,
      opening_hours = ?,
      website = ?,
      highlights = ?,
      price_range = ?,
      images_json = ?,
      updated_at = datetime('now')
     WHERE id = ?`,
  ).run(
    business_name !== undefined && String(business_name).trim()
      ? String(business_name).trim()
      : merchant.business_name,
    description !== undefined ? String(description).trim() : merchant.description,
    address !== undefined && String(address).trim() ? String(address).trim() : merchant.address,
    landmark !== undefined ? String(landmark).trim() : (merchant.landmark || ''),
    google_place_id !== undefined ? String(google_place_id).trim() : (merchant.google_place_id || ''),
    address_source !== undefined ? String(address_source).trim() : (merchant.address_source || 'manual'),
    latitude !== undefined && Number.isFinite(Number(latitude)) ? Number(latitude) : merchant.latitude,
    longitude !== undefined && Number.isFinite(Number(longitude)) ? Number(longitude) : merchant.longitude,
    contact_number !== undefined && String(contact_number).trim()
      ? String(contact_number).trim()
      : merchant.contact_number,
    city !== undefined && String(city).trim() ? String(city).trim() : merchant.city,
    opening_hours !== undefined ? String(opening_hours).trim() : (merchant.opening_hours || ''),
    website !== undefined ? String(website).trim() : (merchant.website || ''),
    highlights !== undefined ? String(highlights).trim() : (merchant.highlights || ''),
    price_range !== undefined ? String(price_range).trim() : (merchant.price_range || ''),
    nextImagesJson,
    merchant.id,
  );
  const updated = resolveMerchantForActor(db, req.user.id);
  return res.json({ success: 1, status: 'success', data: updated });
});

router.get('/reviews', authenticate, requireRole('merchant'), (req, res) => {
  const db = getDb();
  const merchant = resolveMerchantForActor(db, req.user.id);
  if (!merchant) {
    return res.status(404).json({ success: 0, status: 'error', message: 'Merchant not found' });
  }
  const reviews = db
    .prepare(
      `SELECT r.id, r.user_id, r.rating, r.comment, r.created_at, u.name AS user_name
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       WHERE r.merchant_id = ?
       ORDER BY r.created_at DESC`,
    )
    .all(merchant.id);

  const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let ratingSum = 0;
  for (const rev of reviews) {
    const r = Math.min(5, Math.max(1, Math.round(Number(rev.rating) || 0)));
    breakdown[r] = (breakdown[r] || 0) + 1;
    ratingSum += Number(rev.rating) || 0;
  }
  const rating_summary = {
    average_rating: reviews.length > 0 ? Math.round((ratingSum / reviews.length) * 10) / 10 : 0,
    total_reviews: reviews.length,
    breakdown,
  };

  return res.json({
    success: 1,
    status: 'success',
    data: { reviews, rating_summary },
  });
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
    total_limit = 0,
    per_user_limit = 1,
    valid_from,
    valid_until,
    is_featured = 0,
    image_url = '',
  } = req.body || {};

  if (!title || !discount_type || !discount_value || !valid_from || !valid_until) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Missing required campaign fields',
    });
  }
  const normalizedTotalLimit =
    total_limit !== undefined && total_limit !== null && total_limit !== ''
      ? Number(total_limit)
      : 0;
  if (Number(discount_value) <= 0 || Number.isNaN(normalizedTotalLimit) || normalizedTotalLimit < 0 || Number(per_user_limit) < 1) {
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
        Math.floor(normalizedTotalLimit),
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
  if (!merchant.can_manage_campaigns) {
    return res.status(403).json({
      success: 0,
      status: 'error',
      message: 'Only merchant owners or managers can edit campaigns',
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

  const nextType = discount_type !== undefined ? discount_type : existing.discount_type;
  if (!['percentage', 'fixed'].includes(nextType)) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: "discount_type must be 'percentage' or 'fixed'",
    });
  }
  const nextVal = discount_value !== undefined ? Number(discount_value) : Number(existing.discount_value);
  if (!Number.isFinite(nextVal) || nextVal <= 0 || (nextType === 'percentage' && nextVal > 100)) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message:
        nextType === 'percentage'
          ? 'Percentage discount must be between 1 and 100'
          : 'Discount value must be greater than 0',
    });
  }
  const nextMinPurchase =
    min_purchase !== undefined ? Number(min_purchase) : Number(existing.min_purchase || 0);
  if (!Number.isFinite(nextMinPurchase) || nextMinPurchase < 0) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'min_purchase must be 0 or greater',
    });
  }
  const nextMaxDiscount =
    max_discount !== undefined
      ? max_discount === null || max_discount === ''
        ? null
        : Number(max_discount)
      : existing.max_discount;
  if (nextMaxDiscount !== null && (!Number.isFinite(nextMaxDiscount) || nextMaxDiscount < 0)) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'max_discount must be 0 or greater',
    });
  }
  const nextTotalLimit =
    total_limit !== undefined
      ? total_limit === null || total_limit === ''
        ? 0
        : Number(total_limit)
      : Number(existing.total_limit || 0);
  if (!Number.isInteger(nextTotalLimit) || nextTotalLimit < 0 || (nextTotalLimit > 0 && nextTotalLimit < existing.issued_count)) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: `Total limit must be 0 (unlimited) or >= issued coupons (${existing.issued_count})`,
    });
  }
  const nextPerUser =
    per_user_limit !== undefined ? Number(per_user_limit) : Number(existing.per_user_limit || 1);
  if (!Number.isInteger(nextPerUser) || nextPerUser < 1) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'per_user_limit must be at least 1',
    });
  }
  const nextValidFrom = valid_from !== undefined ? valid_from : existing.valid_from;
  const nextValidUntil = valid_until !== undefined ? valid_until : existing.valid_until;
  const vfMs = new Date(nextValidFrom).getTime();
  const vuMs = new Date(nextValidUntil).getTime();
  if (!Number.isFinite(vfMs) || !Number.isFinite(vuMs) || vuMs <= vfMs) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'valid_until must be a valid date after valid_from',
    });
  }
  const nextTitle =
    title !== undefined ? String(title).trim() : existing.title;
  if (!nextTitle) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Campaign title cannot be empty',
    });
  }

  withTransaction(tx => {
    tx.prepare(
      `UPDATE coupon_campaigns SET
        title = ?,
        description = COALESCE(?, description),
        discount_type = ?,
        discount_value = ?,
        min_purchase = ?,
        max_discount = ?,
        total_limit = ?,
        per_user_limit = ?,
        valid_from = ?,
        valid_until = ?
       WHERE id = ?`,
    ).run(
      nextTitle,
      description !== undefined ? String(description).trim() : null,
      nextType,
      nextVal,
      nextMinPurchase,
      nextMaxDiscount,
      nextTotalLimit,
      nextPerUser,
      nextValidFrom,
      nextValidUntil,
      existing.id,
    );

    tx.prepare(
      "UPDATE user_coupons SET expires_at = ? WHERE campaign_id = ? AND status = 'active'",
    ).run(nextValidUntil, existing.id);

    if (existing.offer_id) {
      tx.prepare(
        `UPDATE offers SET
          title = ?,
          description = COALESCE(?, description),
          terms = COALESCE(?, terms),
          image_url = COALESCE(?, image_url)
         WHERE id = ?`,
      ).run(
        nextTitle,
        description !== undefined ? String(description).trim() : null,
        terms !== undefined ? String(terms).trim() : null,
        image_url !== undefined ? image_url : null,
        existing.offer_id,
      );
    }
  }, db);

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
  if (!merchant.can_manage_campaigns) {
    return res.status(403).json({
      success: 0,
      status: 'error',
      message: 'Only merchant owners or managers can change campaign status',
    });
  }
  const camp = db
    .prepare('SELECT * FROM coupon_campaigns WHERE id = ? AND merchant_id = ?')
    .get(campaign_id, merchant.id);
  if (!camp) {
    return res.status(404).json({ success: 0, status: 'error', message: 'Campaign not found' });
  }
  if (camp.status === 'removed') {
    return res.status(403).json({
      success: 0,
      status: 'error',
      message: 'Removed campaigns cannot be reactivated by merchants',
    });
  }

  withTransaction(txDb => {
    txDb.prepare('UPDATE coupon_campaigns SET status = ? WHERE id = ?').run(status, camp.id);
    if (camp.offer_id) {
      txDb.prepare('UPDATE offers SET status = ? WHERE id = ?').run(status, camp.offer_id);
    }
  }, db);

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
              cc.valid_from, cc.valid_until, cc.merchant_id,
              u.name AS customer_name, u.phone AS customer_phone, u.is_active AS customer_active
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
  if (!coupon.customer_active) {
    const err = new Error('Customer account is inactive');
    err.statusCode = 403;
    throw err;
  }
  if (coupon.status === 'redeemed') {
    const err = new Error('Coupon has already been redeemed');
    err.statusCode = 409;
    throw err;
  }
  const expiresMs = new Date(coupon.expires_at).getTime();
  if (coupon.status === 'expired' || !Number.isFinite(expiresMs) || expiresMs < Date.now()) {
    const err = new Error('Coupon has expired');
    err.statusCode = 400;
    throw err;
  }
  if (coupon.campaign_status !== 'active') {
    const err = new Error(`Campaign is ${coupon.campaign_status} and cannot be redeemed`);
    err.statusCode = 400;
    throw err;
  }
  const validFromMs = new Date(coupon.valid_from).getTime();
  const validUntilMs = new Date(coupon.valid_until).getTime();
  const nowMs = Date.now();
  if (!Number.isFinite(validFromMs) || nowMs < validFromMs) {
    const err = new Error('Campaign is not active yet');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isFinite(validUntilMs) || nowMs > validUntilMs) {
    const err = new Error('Campaign has expired');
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
  if (!Number.isFinite(amount) || amount <= 0) {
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
        actualDiscount = Math.min(actualDiscount, amount);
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
      `SELECT ms.*, u.email, u.phone, u.name AS user_name
       FROM merchant_staff ms
       JOIN users u ON u.id = ms.user_id
       WHERE ms.merchant_id = ?
       ORDER BY
         CASE ms.status WHEN 'accepted' THEN 0 WHEN 'pending' THEN 1 ELSE 2 END,
         CASE ms.role_tier WHEN 'manager' THEN 0 ELSE 1 END,
         ms.created_at DESC`,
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
      message: 'Only merchant owners can invite staff',
    });
  }
  const {
    email,
    staff_name,
    role_title,
    role_tier = 'staff',
    can_scan_qr = 1,
    can_manage_campaigns = 0,
  } = req.body || {};

  if (!email || !staff_name) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Staff email and name are required',
    });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const staffUser = db
    .prepare('SELECT id, name, role, is_active FROM users WHERE email = ?')
    .get(normalizedEmail);

  if (!staffUser || !staffUser.is_active) {
    return res.status(404).json({
      success: 0,
      status: 'error',
      message: 'No registered user found with that email',
    });
  }

  if (staffUser.id === req.user.id) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'You are already the business owner',
    });
  }

  if (staffUser.role === 'admin') {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Admin accounts cannot be added as merchant staff',
    });
  }

  const ownsOther = db
    .prepare('SELECT id FROM merchants WHERE owner_user_id = ?')
    .get(staffUser.id);
  if (ownsOther) {
    return res.status(409).json({
      success: 0,
      status: 'error',
      message: 'This user already owns a registered business',
    });
  }

  const activeElsewhere = db
    .prepare(
      "SELECT id FROM merchant_staff WHERE user_id = ? AND merchant_id != ? AND status = 'accepted' AND is_active = 1",
    )
    .get(staffUser.id, merchant.id);
  if (activeElsewhere) {
    return res.status(409).json({
      success: 0,
      status: 'error',
      message: 'This user is already an active staff member at another business',
    });
  }

  const existingHere = db
    .prepare('SELECT id, status FROM merchant_staff WHERE merchant_id = ? AND user_id = ?')
    .get(merchant.id, staffUser.id);
  if (existingHere && existingHere.status === 'accepted') {
    return res.status(409).json({
      success: 0,
      status: 'error',
      message: 'This user is already an active staff member of your business',
    });
  }

  const normalizedTier = role_tier === 'manager' ? 'manager' : 'staff';
  const normalizedTitle =
    String(role_title || '').trim() || (normalizedTier === 'manager' ? 'Manager' : 'Cashier');
  const effectiveCanManageCampaigns = normalizedTier === 'manager' && (can_manage_campaigns === undefined ? true : Boolean(can_manage_campaigns)) ? 1 : 0;
  const effectiveCanScanQr = can_scan_qr ? 1 : 0;

  let staffId;
  if (existingHere) {
    db.prepare(
      `UPDATE merchant_staff SET
        staff_name = ?, role_title = ?, role_tier = ?,
        can_scan_qr = ?, can_manage_campaigns = ?,
        status = 'pending', invited_by_user_id = ?, responded_at = NULL, is_active = 0
       WHERE id = ?`,
    ).run(
      String(staff_name).trim(),
      normalizedTitle,
      normalizedTier,
      effectiveCanScanQr,
      effectiveCanManageCampaigns,
      req.user.id,
      existingHere.id,
    );
    staffId = existingHere.id;
  } else {
    const info = db
      .prepare(
        `INSERT INTO merchant_staff (
          merchant_id, user_id, staff_name, role_title, role_tier,
          can_scan_qr, can_manage_campaigns, status, invited_by_user_id, is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, 0)`,
      )
      .run(
        merchant.id,
        staffUser.id,
        String(staff_name).trim(),
        normalizedTitle,
        normalizedTier,
        effectiveCanScanQr,
        effectiveCanManageCampaigns,
        req.user.id,
      );
    staffId = Number(info.lastInsertRowid);
  }

  db.prepare(
    'INSERT INTO notifications (user_id, title, body, type) VALUES (?, ?, ?, ?)',
  ).run(
    staffUser.id,
    'Staff Invitation',
    `${merchant.business_name} invited you to join as ${normalizedTitle}. Open your Profile or Notifications to accept or decline.`,
    'staff_invite',
  );

  recordAuditLog(db, req.user.id, 'STAFF_INVITED', 'merchant_staff', staffId, {
    merchant_id: merchant.id,
    target_user_id: staffUser.id,
    role_tier: normalizedTier,
  });

  const created = db
    .prepare(
      `SELECT ms.*, u.email, u.phone, u.name AS user_name
       FROM merchant_staff ms
       JOIN users u ON u.id = ms.user_id
       WHERE ms.id = ?`,
    )
    .get(staffId);

  return res.status(201).json({
    success: 1,
    status: 'success',
    message: 'Staff invitation sent. Waiting for user consent.',
    data: created,
  });
});

router.put('/staff/:id', authenticate, requireRole('merchant'), (req, res) => {
  const db = getDb();
  const merchant = resolveMerchantForActor(db, req.user.id);
  if (!merchant || !merchant.is_owner) {
    return res.status(403).json({
      success: 0,
      status: 'error',
      message: 'Only merchant owners can update staff roles',
    });
  }

  const staffRow = db
    .prepare('SELECT * FROM merchant_staff WHERE id = ? AND merchant_id = ?')
    .get(req.params.id, merchant.id);
  if (!staffRow) {
    return res.status(404).json({ success: 0, status: 'error', message: 'Staff member not found' });
  }
  if (staffRow.status !== 'accepted') {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Only accepted staff members can have their permissions updated',
    });
  }

  const { role_tier, role_title, can_scan_qr, can_manage_campaigns } = req.body || {};
  const nextTier =
    role_tier !== undefined
      ? role_tier === 'manager'
        ? 'manager'
        : 'staff'
      : staffRow.role_tier;
  const nextTitle =
    role_title !== undefined && String(role_title).trim()
      ? String(role_title).trim()
      : nextTier === 'manager' && staffRow.role_title === 'Cashier'
        ? 'Manager'
        : nextTier === 'staff' && staffRow.role_title === 'Manager'
          ? 'Cashier'
          : staffRow.role_title;
  const nextCanScan = can_scan_qr !== undefined ? (can_scan_qr ? 1 : 0) : staffRow.can_scan_qr;
  const nextCanManage =
    nextTier === 'manager'
      ? can_manage_campaigns !== undefined
        ? can_manage_campaigns
          ? 1
          : 0
        : 1
      : 0;

  db.prepare(
    `UPDATE merchant_staff SET
      role_tier = ?, role_title = ?, can_scan_qr = ?, can_manage_campaigns = ?
     WHERE id = ?`,
  ).run(nextTier, nextTitle, nextCanScan, nextCanManage, staffRow.id);

  recordAuditLog(db, req.user.id, 'STAFF_UPDATED', 'merchant_staff', staffRow.id, {
    role_tier: nextTier,
    can_scan_qr: nextCanScan,
    can_manage_campaigns: nextCanManage,
  });

  const updated = db
    .prepare(
      `SELECT ms.*, u.email, u.phone, u.name AS user_name
       FROM merchant_staff ms
       JOIN users u ON u.id = ms.user_id
       WHERE ms.id = ?`,
    )
    .get(staffRow.id);

  return res.json({
    success: 1,
    status: 'success',
    message: 'Staff role updated',
    data: updated,
  });
});

router.delete('/staff/:id', authenticate, requireRole('merchant'), (req, res) => {
  const db = getDb();
  const merchant = resolveMerchantForActor(db, req.user.id);
  if (!merchant || !merchant.is_owner) {
    return res.status(403).json({
      success: 0,
      status: 'error',
      message: 'Only merchant owners can remove staff',
    });
  }

  const staffRow = db
    .prepare('SELECT * FROM merchant_staff WHERE id = ? AND merchant_id = ?')
    .get(req.params.id, merchant.id);
  if (!staffRow) {
    return res.status(404).json({ success: 0, status: 'error', message: 'Staff member not found' });
  }
  if (staffRow.status !== 'accepted') {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Only accepted staff members can have their permissions updated',
    });
  }

  withTransaction(tx => {
    tx.prepare('DELETE FROM merchant_staff WHERE id = ?').run(staffRow.id);

    const ownsMerchant = tx
      .prepare('SELECT id FROM merchants WHERE owner_user_id = ?')
      .get(staffRow.user_id);
    const otherActiveStaff = tx
      .prepare(
        "SELECT id FROM merchant_staff WHERE user_id = ? AND status = 'accepted' AND is_active = 1",
      )
      .get(staffRow.user_id);

    if (!ownsMerchant && !otherActiveStaff) {
      tx.prepare("UPDATE users SET role = 'customer' WHERE id = ? AND role = 'merchant'").run(
        staffRow.user_id,
      );
    }

    if (staffRow.status === 'accepted') {
      tx.prepare(
        'INSERT INTO notifications (user_id, title, body, type) VALUES (?, ?, ?, ?)',
      ).run(
        staffRow.user_id,
        'Staff Access Removed',
        `Your staff access at ${merchant.business_name} has been removed by the business owner.`,
        'staff_removed',
      );
    }

    recordAuditLog(tx, req.user.id, 'STAFF_REMOVED', 'merchant_staff', staffRow.id, {
      merchant_id: merchant.id,
      removed_user_id: staffRow.user_id,
    });
  }, db);

  return res.json({
    success: 1,
    status: 'success',
    message:
      staffRow.status === 'pending'
        ? 'Staff invitation cancelled'
        : 'Staff member removed',
  });
});

// Any authenticated user (including customers) can view & respond to their staff invitations
router.get('/staff-invitations', authenticate, (req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT ms.id, ms.merchant_id, ms.staff_name, ms.role_title, ms.role_tier,
              ms.can_scan_qr, ms.can_manage_campaigns, ms.status, ms.created_at,
              m.business_name, m.city, m.address, m.email AS business_email,
              u.name AS invited_by_name
       FROM merchant_staff ms
       JOIN merchants m ON m.id = ms.merchant_id
       LEFT JOIN users u ON u.id = ms.invited_by_user_id
       WHERE ms.user_id = ? AND ms.status = 'pending'
       ORDER BY ms.created_at DESC`,
    )
    .all(req.user.id);
  return res.json({ success: 1, status: 'success', data: rows });
});

router.post('/staff-invitations/:id/respond', authenticate, (req, res) => {
  const { action } = req.body || {};
  if (!['accept', 'decline'].includes(action)) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: "Action must be 'accept' or 'decline'",
    });
  }

  const db = getDb();
  const invite = db
    .prepare(
      `SELECT ms.*, m.business_name, m.owner_user_id
       FROM merchant_staff ms
       JOIN merchants m ON m.id = ms.merchant_id
       WHERE ms.id = ? AND ms.user_id = ? AND ms.status = 'pending'`,
    )
    .get(req.params.id, req.user.id);

  if (!invite) {
    return res.status(404).json({
      success: 0,
      status: 'error',
      message: 'Pending staff invitation not found',
    });
  }

  if (action === 'decline') {
    withTransaction(tx => {
      tx.prepare(
        "UPDATE merchant_staff SET status = 'declined', is_active = 0, responded_at = datetime('now') WHERE id = ?",
      ).run(invite.id);
      tx.prepare(
        'INSERT INTO notifications (user_id, title, body, type) VALUES (?, ?, ?, ?)',
      ).run(
        invite.owner_user_id,
        'Staff Invitation Declined',
        `${req.user.name} declined your invitation to join ${invite.business_name}.`,
        'staff_invite_response',
      );
      recordAuditLog(tx, req.user.id, 'STAFF_INVITE_DECLINED', 'merchant_staff', invite.id, {
        merchant_id: invite.merchant_id,
      });
    }, db);

    return res.json({
      success: 1,
      status: 'success',
      message: 'Staff invitation declined',
    });
  }

  // Accept flow (atomic inside transaction to prevent concurrent multi-business accept)
  try {
    withTransaction(tx => {
      const ownsMerchant = tx
        .prepare('SELECT id FROM merchants WHERE owner_user_id = ?')
        .get(req.user.id);
      if (ownsMerchant) {
        const err = new Error('You already own a business and cannot join as staff');
        err.statusCode = 409;
        throw err;
      }

      const activeElsewhere = tx
        .prepare(
          "SELECT id FROM merchant_staff WHERE user_id = ? AND id != ? AND status = 'accepted' AND is_active = 1",
        )
        .get(req.user.id, invite.id);
      if (activeElsewhere) {
        const err = new Error('You are already an active staff member at another business');
        err.statusCode = 409;
        throw err;
      }

      const upd = tx
        .prepare(
          "UPDATE merchant_staff SET status = 'accepted', is_active = 1, responded_at = datetime('now') WHERE id = ? AND status = 'pending'",
        )
        .run(invite.id);
      if (upd.changes !== 1) {
        const err = new Error('Pending staff invitation not found');
        err.statusCode = 404;
        throw err;
      }
      tx.prepare("UPDATE users SET role = 'merchant' WHERE id = ? AND role = 'customer'").run(
        req.user.id,
      );
      tx.prepare(
        'INSERT INTO notifications (user_id, title, body, type) VALUES (?, ?, ?, ?)',
      ).run(
        invite.owner_user_id,
        'Staff Invitation Accepted',
        `${req.user.name} accepted your invitation and joined ${invite.business_name} as ${invite.role_title}.`,
        'staff_invite_response',
      );
      recordAuditLog(tx, req.user.id, 'STAFF_INVITE_ACCEPTED', 'merchant_staff', invite.id, {
        merchant_id: invite.merchant_id,
      });
    }, db);
  } catch (err) {
    return res.status(err.statusCode || 400).json({
      success: 0,
      status: 'error',
      message: err.message,
    });
  }

  return res.json({
    success: 1,
    status: 'success',
    message: `You have joined ${invite.business_name} as ${invite.role_title}!`,
  });
});

module.exports = router;
