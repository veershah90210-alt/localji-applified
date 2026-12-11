const express = require('express');
const { getDb } = require('../db/connection');
const { authenticate, requireRole } = require('../middleware/auth');
const { recordAuditLog } = require('../utils/audit');

const router = express.Router();

router.use(authenticate, requireRole('admin'));

router.get('/analytics', (_req, res) => {
  const db = getDb();
  const totalUsers = db.prepare('SELECT COUNT(*) AS cnt FROM users').get().cnt;
  const totalMerchants = db.prepare('SELECT COUNT(*) AS cnt FROM merchants').get().cnt;
  const pendingMerchants = db
    .prepare("SELECT COUNT(*) AS cnt FROM merchants WHERE status = 'pending'")
    .get().cnt;
  const activeCampaigns = db
    .prepare(
      "SELECT COUNT(*) AS cnt FROM coupon_campaigns WHERE status = 'active' AND valid_until >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now')",
    )
    .get().cnt;
  const totalCouponsIssued = db.prepare('SELECT COUNT(*) AS cnt FROM user_coupons').get().cnt;
  const totalRedemptions = db.prepare('SELECT COUNT(*) AS cnt FROM redemptions').get().cnt;
  const totalCustomerSavings = db
    .prepare('SELECT COALESCE(SUM(actual_discount), 0) AS total FROM redemptions')
    .get().total;
  const openReports = db
    .prepare("SELECT COUNT(*) AS cnt FROM reports WHERE status = 'open'")
    .get().cnt;

  return res.json({
    success: 1,
    status: 'success',
    data: {
      total_users: totalUsers,
      total_merchants: totalMerchants,
      pending_merchants: pendingMerchants,
      active_campaigns: activeCampaigns,
      total_coupons_issued: totalCouponsIssued,
      total_redemptions: totalRedemptions,
      total_customer_savings: Number(totalCustomerSavings || 0),
      open_reports: openReports,
    },
  });
});

router.get('/merchants', (req, res) => {
  const { status } = req.query;
  const db = getDb();
  let query = `
    SELECT m.*, c.name AS category_name, u.name AS owner_name
    FROM merchants m
    LEFT JOIN categories c ON c.id = m.category_id
    JOIN users u ON u.id = m.owner_user_id
  `;
  const params = [];
  if (status) {
    query += ' WHERE m.status = ?';
    params.push(status);
  }
  query += ' ORDER BY m.created_at DESC';
  const rows = db.prepare(query).all(...params);
  return res.json({ success: 1, status: 'success', data: rows });
});

router.post('/merchants/status', (req, res) => {
  const { merchant_id, status, reason = '' } = req.body || {};
  if (!merchant_id || !['approved', 'rejected', 'suspended', 'pending'].includes(status)) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Valid merchant_id and status are required',
    });
  }
  const db = getDb();
  const merchant = db.prepare('SELECT * FROM merchants WHERE id = ?').get(merchant_id);
  if (!merchant) {
    return res.status(404).json({ success: 0, status: 'error', message: 'Merchant not found' });
  }

  db.prepare(
    "UPDATE merchants SET status = ?, rejection_reason = ?, updated_at = datetime('now') WHERE id = ?",
  ).run(status, String(reason || ''), merchant.id);

  if (status === 'suspended') {
    db.prepare("UPDATE coupon_campaigns SET status = 'paused' WHERE merchant_id = ? AND status = 'active'").run(
      merchant.id,
    );
    db.prepare("UPDATE offers SET status = 'paused' WHERE merchant_id = ? AND status = 'active'").run(
      merchant.id,
    );
  }

  db.prepare(
    'INSERT INTO notifications (user_id, title, body, type) VALUES (?, ?, ?, ?)',
  ).run(
    merchant.owner_user_id,
    `Merchant Account ${status.toUpperCase()}`,
    `Your business "${merchant.business_name}" status is now ${status}.`,
    'merchant_status',
  );

  recordAuditLog(db, req.user.id, `MERCHANT_${status.toUpperCase()}`, 'merchant', merchant.id, {
    reason,
  });

  return res.json({
    success: 1,
    status: 'success',
    message: `Merchant status updated to ${status}`,
  });
});

router.get('/reports', (_req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT r.*, u.name AS reporter_name, o.title AS offer_title, m.business_name
       FROM reports r
       JOIN users u ON u.id = r.reporter_user_id
       LEFT JOIN offers o ON o.id = r.offer_id
       LEFT JOIN merchants m ON m.id = r.merchant_id
       ORDER BY r.created_at DESC`,
    )
    .all();
  return res.json({ success: 1, status: 'success', data: rows });
});

router.post('/offers/moderate', (req, res) => {
  const { report_id, offer_id, action, admin_note = '' } = req.body || {};
  const db = getDb();

  if (action === 'remove_offer' && offer_id) {
    db.prepare("UPDATE offers SET status = 'removed' WHERE id = ?").run(offer_id);
    db.prepare("UPDATE coupon_campaigns SET status = 'removed' WHERE offer_id = ?").run(offer_id);
    recordAuditLog(db, req.user.id, 'OFFER_REMOVED', 'offer', offer_id, { admin_note });
  }

  if (report_id) {
    const nextStatus = action === 'dismiss' ? 'dismissed' : 'resolved';
    db.prepare('UPDATE reports SET status = ?, admin_note = ? WHERE id = ?').run(
      nextStatus,
      admin_note,
      report_id,
    );
  }

  return res.json({
    success: 1,
    status: 'success',
    message: 'Moderation action applied',
  });
});

router.post('/brand-offers', (req, res) => {
  const {
    brand_name,
    title,
    description = '',
    coupon_code = '',
    redemption_url,
    terms = '',
    valid_from,
    valid_until,
    status = 'active',
  } = req.body || {};

  if (!brand_name || !title || !redemption_url || !valid_from || !valid_until) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Brand name, title, redemption URL, and validity dates are required',
    });
  }

  const db = getDb();
  const info = db
    .prepare(
      `INSERT INTO brand_offers (
        brand_name, title, description, coupon_code, redemption_url, terms, valid_from, valid_until, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      brand_name,
      title,
      description,
      coupon_code,
      redemption_url,
      terms,
      valid_from,
      valid_until,
      status,
    );

  const id = Number(info.lastInsertRowid);
  recordAuditLog(db, req.user.id, 'BRAND_OFFER_CREATED', 'brand_offer', id);
  const created = db.prepare('SELECT * FROM brand_offers WHERE id = ?').get(id);
  return res.status(201).json({ success: 1, status: 'success', data: created });
});

router.put('/brand-offers/:id', (req, res) => {
  const { brand_name, title, description, coupon_code, redemption_url, terms, status } =
    req.body || {};
  const db = getDb();
  const existing = db.prepare('SELECT * FROM brand_offers WHERE id = ?').get(req.params.id);
  if (!existing) {
    return res.status(404).json({ success: 0, status: 'error', message: 'Brand offer not found' });
  }
  if (status !== undefined && !['active', 'inactive', 'expired'].includes(status)) {
    return res.status(400).json({ success: 0, status: 'error', message: 'Invalid status' });
  }
  db.prepare(
    `UPDATE brand_offers SET
      brand_name = ?,
      title = ?,
      description = ?,
      coupon_code = ?,
      redemption_url = ?,
      terms = ?,
      status = ?,
      last_verified_at = datetime('now')
     WHERE id = ?`,
  ).run(
    brand_name !== undefined && String(brand_name).trim()
      ? String(brand_name).trim()
      : existing.brand_name,
    title !== undefined && String(title).trim() ? String(title).trim() : existing.title,
    description !== undefined ? String(description).trim() : existing.description,
    coupon_code !== undefined ? String(coupon_code).trim() : existing.coupon_code,
    redemption_url !== undefined ? String(redemption_url).trim() : existing.redemption_url,
    terms !== undefined ? String(terms).trim() : existing.terms,
    status !== undefined ? status : existing.status,
    existing.id,
  );
  recordAuditLog(db, req.user.id, 'BRAND_OFFER_UPDATED', 'brand_offer', existing.id);
  const updated = db.prepare('SELECT * FROM brand_offers WHERE id = ?').get(existing.id);
  return res.json({ success: 1, status: 'success', data: updated });
});

router.post('/categories', (req, res) => {
  const { name, icon = 'pricetag-outline' } = req.body || {};
  const trimmedName = String(name || '').trim();
  if (!trimmedName) {
    return res.status(400).json({ success: 0, status: 'error', message: 'Name is required' });
  }
  const db = getDb();
  const existing = db
    .prepare('SELECT id FROM categories WHERE LOWER(name) = LOWER(?)')
    .get(trimmedName);
  if (existing) {
    return res.status(409).json({ success: 0, status: 'error', message: 'Category already exists' });
  }
  const info = db
    .prepare('INSERT INTO categories (name, icon) VALUES (?, ?)')
    .run(trimmedName, icon);
  recordAuditLog(db, req.user.id, 'CATEGORY_CREATED', 'category', Number(info.lastInsertRowid));
  return res.status(201).json({ success: 1, status: 'success', message: 'Category created' });
});

router.get('/audit-logs', (_req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT al.*, u.name AS actor_name, u.role AS actor_role
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.actor_user_id
       ORDER BY al.created_at DESC, al.id DESC
       LIMIT 100`,
    )
    .all();
  return res.json({ success: 1, status: 'success', data: rows });
});

module.exports = router;
