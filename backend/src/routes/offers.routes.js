const express = require('express');
const { getDb, withTransaction } = require('../db/connection');
const { authenticate, optionalAuth } = require('../middleware/auth');
const { haversineDistanceKm } = require('../utils/geo');

const router = express.Router();

function enrichOffer(row, lat, lng) {
  const distance_km =
    lat && lng ? haversineDistanceKm(lat, lng, row.latitude, row.longitude) : null;
  return {
    ...row,
    distance_km,
    remaining_coupons:
      row.total_limit && row.total_limit > 0
        ? Math.max(0, row.total_limit - (row.issued_count || 0))
        : null,
  };
}

function scoreSearchMatch(rawQuery, primaryTexts = [], tagTexts = [], bodyTexts = []) {
  const q = String(rawQuery || '').trim().toLowerCase();
  if (!q) return 0;
  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return 0;

  const primary = primaryTexts.filter(Boolean).join(' ').toLowerCase();
  const tags = tagTexts.filter(Boolean).join(' ').toLowerCase();
  const body = bodyTexts.filter(Boolean).join(' ').toLowerCase();
  const combined = `${primary} ${tags} ${body}`;

  let score = 0;
  if (primary === q) score += 140;
  else if (primary.startsWith(q)) score += 90;
  else if (primary.includes(q)) score += 65;

  if (tags.includes(q)) score += 45;
  if (body.includes(q)) score += 20;

  let matchedTokens = 0;
  for (const tok of tokens) {
    let tokMatched = false;
    if (primary.includes(tok)) {
      score += 35;
      tokMatched = true;
    }
    if (tags.includes(tok)) {
      score += 24;
      tokMatched = true;
    }
    if (body.includes(tok)) {
      score += 10;
      tokMatched = true;
    }
    if (tokMatched) matchedTokens += 1;
  }

  if (matchedTokens === 0) return 0;
  if (tokens.length > 1) {
    score += Math.round((matchedTokens / tokens.length) * 40);
    // Slight penalty if not all tokens matched anywhere
    if (matchedTokens < tokens.length && !combined.includes(q)) {
      score = Math.max(1, Math.round(score * 0.55));
    }
  }
  return score;
}

function baseOfferQuery() {
  return `
    SELECT
      o.id, o.title, o.description, o.terms, o.image_url, o.views_count, o.is_featured, o.created_at,
      m.id AS merchant_id, m.business_name, m.address, m.landmark, m.city, m.latitude, m.longitude, m.contact_number,
      m.highlights, m.images_json AS merchant_images_json,
      c.id AS category_id, c.name AS category_name,
      cc.id AS campaign_id, cc.discount_type, cc.discount_value, cc.min_purchase, cc.max_discount,
      cc.total_limit, cc.issued_count, cc.per_user_limit, cc.valid_from, cc.valid_until, cc.status AS campaign_status
    FROM offers o
    JOIN merchants m ON m.id = o.merchant_id
    JOIN users u ON u.id = m.owner_user_id
    LEFT JOIN categories c ON c.id = o.category_id
    INNER JOIN coupon_campaigns cc ON cc.offer_id = o.id
      AND cc.status = 'active'
      AND (cc.total_limit <= 0 OR cc.issued_count < cc.total_limit)
      AND cc.valid_from <= strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
      AND cc.valid_until >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    WHERE o.status = 'active' AND m.status = 'approved' AND u.is_active = 1
  `;
}

router.get('/offers/home', optionalAuth, (req, res) => {
  const { lat, lng, city } = req.query;
  const db = getDb();

  let allOffers = db.prepare(`${baseOfferQuery()} ORDER BY o.created_at DESC`).all();
  const unfilteredEnriched = allOffers.map(row => enrichOffer(row, lat, lng));

  const hasExplicitCity = city && String(city).trim() !== '' && city !== 'Nearby (GPS)';
  let filteredOffers = allOffers;
  if (hasExplicitCity) {
    filteredOffers = allOffers.filter(
      o => String(o.city).toLowerCase() === String(city).trim().toLowerCase(),
    );
  }

  let enriched = filteredOffers.map(row => enrichOffer(row, lat, lng));
  if (!hasExplicitCity && lat && lng) {
    enriched = enriched.filter(o => o.distance_km === null || o.distance_km <= 50);
  }
  if (!hasExplicitCity && enriched.length === 0 && unfilteredEnriched.length > 0) {
    enriched = [...unfilteredEnriched].sort(
      (a, b) => (a.distance_km ?? 9999) - (b.distance_km ?? 9999),
    );
  }

  const featured = enriched.filter(o => o.is_featured === 1).slice(0, 10);
  const nearby = [...enriched]
    .sort((a, b) => (a.distance_km ?? 9999) - (b.distance_km ?? 9999))
    .slice(0, 10);
  const trending = [...enriched]
    .sort((a, b) => (b.issued_count || 0) + (b.views_count || 0) - ((a.issued_count || 0) + (a.views_count || 0)))
    .slice(0, 10);
  const recent = enriched.slice(0, 10);

  let recommended = enriched;
  if (req.user) {
    const interests = db
      .prepare('SELECT category_id FROM user_interests WHERE user_id = ?')
      .all(req.user.id)
      .map(r => r.category_id);
    if (interests.length > 0) {
      const matched = enriched.filter(o => interests.includes(o.category_id));
      if (matched.length > 0) recommended = matched;
    }
  }

  let popular_merchants = db
    .prepare(
      `SELECT m.id, m.business_name, m.address, m.city, m.latitude, m.longitude, m.followers_count, m.images_json,
              c.name AS category_name,
              (SELECT COUNT(*) FROM coupon_campaigns cc WHERE cc.merchant_id = m.id AND cc.status = 'active') AS active_campaigns_count
       FROM merchants m
       JOIN users u ON u.id = m.owner_user_id
       LEFT JOIN categories c ON c.id = m.category_id
       WHERE m.status = 'approved' AND u.is_active = 1
       ORDER BY m.followers_count DESC, m.id DESC`,
    )
    .all()
    .map(m => ({
      ...m,
      distance_km: lat && lng ? haversineDistanceKm(lat, lng, m.latitude, m.longitude) : null,
    }));

  const allMerchants = popular_merchants;
  if (hasExplicitCity) {
    popular_merchants = popular_merchants.filter(
      m => String(m.city).toLowerCase() === String(city).trim().toLowerCase(),
    );
  } else if (lat && lng) {
    popular_merchants = popular_merchants.filter(
      m => m.distance_km === null || m.distance_km <= 50,
    );
  }
  if (!hasExplicitCity && popular_merchants.length === 0 && allMerchants.length > 0) {
    popular_merchants = [...allMerchants].sort(
      (a, b) => (a.distance_km ?? 9999) - (b.distance_km ?? 9999),
    );
  }
  popular_merchants = popular_merchants.slice(0, 10);

  const nowIso = new Date().toISOString();
  const brand_offers = db
    .prepare(
      `SELECT * FROM brand_offers
       WHERE status = 'active'
         AND (valid_from IS NULL OR valid_from = '' OR valid_from <= ?)
         AND (valid_until IS NULL OR valid_until = '' OR valid_until >= ?)
       ORDER BY id DESC LIMIT 10`,
    )
    .all(nowIso, nowIso);

  return res.json({
    success: 1,
    status: 'success',
    data: {
      featured,
      nearby,
      trending,
      popular_merchants,
      recommended: recommended.slice(0, 10),
      recent,
      brand_offers,
    },
  });
});

router.get('/offers/search', optionalAuth, (req, res) => {
  const { q = '', category_id, city, max_distance_km, min_discount, sort = 'recent', lat, lng } = req.query;
  const db = getDb();
  let rows = db.prepare(baseOfferQuery()).all();

  if (q) {
    rows = rows
      .map(r => {
        const discountStr =
          r.discount_type === 'percentage'
            ? `${r.discount_value}% off`
            : `${r.discount_value || ''} off`;
        const match_score = scoreSearchMatch(
          q,
          [r.title, r.business_name],
          [r.category_name, r.highlights, discountStr],
          [r.description, r.terms, r.address, r.landmark, r.city],
        );
        return { ...r, match_score };
      })
      .filter(r => r.match_score > 0);
  }
  if (category_id) {
    rows = rows.filter(r => String(r.category_id) === String(category_id));
  }
  if (city) {
    rows = rows.filter(r => String(r.city).toLowerCase() === String(city).toLowerCase());
  }
  if (min_discount) {
    const minPct = Number(min_discount);
    rows = rows.filter(r => {
      const val = Number(r.discount_value) || 0;
      if (r.discount_type === 'percentage') return val >= minPct;
      const minBill = Number(r.min_purchase) || 0;
      if (minBill <= 0) return val > 0;
      return (val / minBill) * 100 >= minPct;
    });
  }

  let enriched = rows.map(r => enrichOffer(r, lat, lng));

  if (max_distance_km && lat && lng) {
    enriched = enriched.filter(
      r => r.distance_km === null || r.distance_km <= Number(max_distance_km),
    );
  }

  if (sort === 'distance') {
    enriched.sort((a, b) => (a.distance_km ?? 9999) - (b.distance_km ?? 9999));
  } else if (sort === 'discount') {
    enriched.sort((a, b) => (b.discount_value || 0) - (a.discount_value || 0));
  } else if (sort === 'popular') {
    enriched.sort((a, b) => (b.issued_count || 0) - (a.issued_count || 0));
  } else {
    enriched.sort((a, b) => b.id - a.id);
  }

  return res.json({
    success: 1,
    status: 'success',
    data: enriched,
  });
});

router.get('/search', optionalAuth, (req, res) => {
  const { q = '', city, lat, lng } = req.query;
  const trimmedQ = String(q || '').trim();
  if (!trimmedQ) {
    return res.json({ success: 1, status: 'success', data: [] });
  }

  const db = getDb();
  const hasExplicitCity = city && String(city).trim() !== '' && city !== 'Nearby (GPS)';
  const cityLower = hasExplicitCity ? String(city).trim().toLowerCase() : '';

  const offerRows = db.prepare(baseOfferQuery()).all();
  const merchantRows = db
    .prepare(
      `SELECT m.*, c.name AS category_name,
              (SELECT COUNT(*) FROM coupon_campaigns cc WHERE cc.merchant_id = m.id AND cc.status = 'active' AND cc.valid_until >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) AS active_campaigns_count
       FROM merchants m
       JOIN users u ON u.id = m.owner_user_id
       LEFT JOIN categories c ON c.id = m.category_id
       WHERE m.status = 'approved' AND u.is_active = 1`,
    )
    .all();

  const nowIso = new Date().toISOString();
  const brandRows = db
    .prepare(
      `SELECT * FROM brand_offers
       WHERE status = 'active'
         AND (valid_from IS NULL OR valid_from = '' OR valid_from <= ?)
         AND (valid_until IS NULL OR valid_until = '' OR valid_until >= ?)`,
    )
    .all(nowIso, nowIso);

  const results = [];

  for (const r of offerRows) {
    const discountStr =
      r.discount_type === 'percentage'
        ? `${r.discount_value}% off`
        : `${r.discount_value || ''} off`;
    let score = scoreSearchMatch(
      trimmedQ,
      [r.title, r.business_name],
      [r.category_name, r.highlights, discountStr],
      [r.description, r.terms, r.address, r.landmark, r.city],
    );
    if (score <= 0) continue;
    if (cityLower && String(r.city || '').toLowerCase() === cityLower) {
      score += 8;
    }
    const enriched = enrichOffer(r, lat, lng);
    results.push({
      kind: 'offer',
      key: `offer-${r.id}`,
      match_score: score,
      ...enriched,
    });
  }

  for (const m of merchantRows) {
    let score = scoreSearchMatch(
      trimmedQ,
      [m.business_name],
      [m.category_name, m.highlights],
      [m.description, m.address, m.landmark, m.city],
    );
    if (score <= 0) continue;
    if (cityLower && String(m.city || '').toLowerCase() === cityLower) {
      score += 8;
    }
    const distance_km =
      lat && lng ? haversineDistanceKm(lat, lng, m.latitude, m.longitude) : null;
    results.push({
      kind: 'merchant',
      key: `merchant-${m.id}`,
      match_score: score,
      distance_km,
      ...m,
    });
  }

  for (const b of brandRows) {
    const score = scoreSearchMatch(
      trimmedQ,
      [b.brand_name, b.title],
      [b.coupon_code],
      [b.description, b.terms],
    );
    if (score <= 0) continue;
    results.push({
      kind: 'brand',
      key: `brand-${b.id}`,
      match_score: score,
      distance_km: null,
      ...b,
    });
  }

  results.sort((a, b) => {
    if (b.match_score !== a.match_score) return b.match_score - a.match_score;
    const distA = a.distance_km ?? 9999;
    const distB = b.distance_km ?? 9999;
    if (distA !== distB) return distA - distB;
    return (b.id || 0) - (a.id || 0);
  });

  return res.json({
    success: 1,
    status: 'success',
    data: results,
  });
});

router.get('/offers/:id', optionalAuth, (req, res) => {
  const db = getDb();
  const { lat, lng } = req.query;
  const row = db
    .prepare(
      `SELECT
        o.*, m.business_name, m.address, m.city, m.latitude, m.longitude, m.contact_number, m.email AS merchant_email,
        c.name AS category_name,
        cc.id AS campaign_id, cc.discount_type, cc.discount_value, cc.min_purchase, cc.max_discount,
        cc.total_limit, cc.issued_count, cc.per_user_limit, cc.valid_from, cc.valid_until, cc.status AS campaign_status
       FROM offers o
       JOIN merchants m ON m.id = o.merchant_id
       JOIN users u ON u.id = m.owner_user_id
       LEFT JOIN categories c ON c.id = o.category_id
       LEFT JOIN coupon_campaigns cc ON cc.offer_id = o.id
         AND cc.status = 'active'
         AND cc.valid_from <= strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         AND cc.valid_until >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE o.id = ? AND o.status = 'active' AND m.status = 'approved' AND u.is_active = 1`,
    )
    .get(req.params.id);

  if (!row) {
    return res.status(404).json({
      success: 0,
      status: 'error',
      message: 'Offer not found',
    });
  }

  db.prepare('UPDATE offers SET views_count = views_count + 1 WHERE id = ?').run(row.id);

  let is_favorite = false;
  let user_claimed_count = 0;
  let user_coupon = null;
  if (req.user) {
    const nowIso = new Date().toISOString();
    db.prepare(
      "UPDATE user_coupons SET status = 'expired' WHERE user_id = ? AND status = 'active' AND expires_at < ?",
    ).run(req.user.id, nowIso);

    is_favorite = Boolean(
      db
        .prepare('SELECT 1 FROM favorite_offers WHERE user_id = ? AND offer_id = ?')
        .get(req.user.id, row.id),
    );
    if (row.campaign_id) {
      const cnt = db
        .prepare('SELECT COUNT(*) AS cnt FROM user_coupons WHERE campaign_id = ? AND user_id = ?')
        .get(row.campaign_id, req.user.id);
      user_claimed_count = cnt?.cnt || 0;

      user_coupon =
        db
          .prepare(
            `SELECT uc.id, uc.campaign_id, uc.coupon_code, uc.qr_payload, uc.issued_at, uc.expires_at, uc.status,
                    cc.title AS offer_title, cc.discount_type, cc.discount_value, cc.min_purchase, cc.max_discount,
                    m.id AS merchant_id, m.business_name, m.address
             FROM user_coupons uc
             JOIN coupon_campaigns cc ON cc.id = uc.campaign_id
             JOIN merchants m ON m.id = cc.merchant_id
             WHERE uc.campaign_id = ? AND uc.user_id = ?
             ORDER BY uc.issued_at DESC LIMIT 1`,
          )
          .get(row.campaign_id, req.user.id) || null;
    }
  }

  return res.json({
    success: 1,
    status: 'success',
    data: {
      ...enrichOffer(row, lat, lng),
      is_favorite,
      user_claimed_count,
      user_coupon,
    },
  });
});

router.get('/merchants', optionalAuth, (req, res) => {
  const { q = '', city, lat, lng } = req.query;
  const db = getDb();
  let rows = db
    .prepare(
      `SELECT m.*, c.name AS category_name,
              (SELECT COUNT(*) FROM coupon_campaigns cc WHERE cc.merchant_id = m.id AND cc.status = 'active' AND cc.valid_until >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) AS active_campaigns_count
       FROM merchants m
       JOIN users u ON u.id = m.owner_user_id
       LEFT JOIN categories c ON c.id = m.category_id
       WHERE m.status = 'approved' AND u.is_active = 1
       ORDER BY m.followers_count DESC, m.id DESC`,
    )
    .all();

  if (q) {
    const query = String(q).toLowerCase();
    rows = rows.filter(
      m =>
        m.business_name.toLowerCase().includes(query) ||
        (m.category_name || '').toLowerCase().includes(query) ||
        (m.city || '').toLowerCase().includes(query) ||
        (m.address || '').toLowerCase().includes(query) ||
        (m.description || '').toLowerCase().includes(query) ||
        (m.highlights || '').toLowerCase().includes(query),
    );
  }
  const hasExplicitCity = city && String(city).trim() !== '' && city !== 'Nearby (GPS)';
  if (hasExplicitCity) {
    rows = rows.filter(
      m => String(m.city).toLowerCase() === String(city).trim().toLowerCase(),
    );
  }

  let enriched = rows.map(m => ({
    ...m,
    distance_km: lat && lng ? haversineDistanceKm(lat, lng, m.latitude, m.longitude) : null,
  }));
  if (!hasExplicitCity && lat && lng) {
    enriched = enriched.filter(m => m.distance_km === null || m.distance_km <= 50);
  }

  return res.json({
    success: 1,
    status: 'success',
    data: enriched,
  });
});

router.get('/search', optionalAuth, (req, res) => {
  const { q = '', city, lat, lng } = req.query;
  const trimmedQ = String(q || '').trim();
  if (!trimmedQ) {
    return res.json({ success: 1, status: 'success', data: [] });
  }

  const db = getDb();
  const hasExplicitCity = city && String(city).trim() !== '' && city !== 'Nearby (GPS)';
  const cityLower = hasExplicitCity ? String(city).trim().toLowerCase() : '';

  const offerRows = db.prepare(baseOfferQuery()).all();
  const merchantRows = db
    .prepare(
      `SELECT m.*, c.name AS category_name,
              (SELECT COUNT(*) FROM coupon_campaigns cc WHERE cc.merchant_id = m.id AND cc.status = 'active' AND cc.valid_until >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) AS active_campaigns_count
       FROM merchants m
       JOIN users u ON u.id = m.owner_user_id
       LEFT JOIN categories c ON c.id = m.category_id
       WHERE m.status = 'approved' AND u.is_active = 1`,
    )
    .all();

  const nowIso = new Date().toISOString();
  const brandRows = db
    .prepare(
      `SELECT * FROM brand_offers
       WHERE status = 'active'
         AND (valid_from IS NULL OR valid_from = '' OR valid_from <= ?)
         AND (valid_until IS NULL OR valid_until = '' OR valid_until >= ?)`,
    )
    .all(nowIso, nowIso);

  const results = [];

  for (const r of offerRows) {
    const discountStr =
      r.discount_type === 'percentage'
        ? `${r.discount_value}% off`
        : `${r.discount_value || ''} off`;
    let score = scoreSearchMatch(
      trimmedQ,
      [r.title, r.business_name],
      [r.category_name, r.highlights, discountStr],
      [r.description, r.terms, r.address, r.landmark, r.city],
    );
    if (score <= 0) continue;
    if (cityLower && String(r.city || '').toLowerCase() === cityLower) {
      score += 8;
    }
    const enriched = enrichOffer(r, lat, lng);
    results.push({
      kind: 'offer',
      key: `offer-${r.id}`,
      match_score: score,
      ...enriched,
    });
  }

  for (const m of merchantRows) {
    let score = scoreSearchMatch(
      trimmedQ,
      [m.business_name],
      [m.category_name, m.highlights],
      [m.description, m.address, m.landmark, m.city],
    );
    if (score <= 0) continue;
    if (cityLower && String(m.city || '').toLowerCase() === cityLower) {
      score += 8;
    }
    const distance_km =
      lat && lng ? haversineDistanceKm(lat, lng, m.latitude, m.longitude) : null;
    results.push({
      kind: 'merchant',
      key: `merchant-${m.id}`,
      match_score: score,
      distance_km,
      ...m,
    });
  }

  for (const b of brandRows) {
    const score = scoreSearchMatch(
      trimmedQ,
      [b.brand_name, b.title],
      [b.coupon_code],
      [b.description, b.terms],
    );
    if (score <= 0) continue;
    results.push({
      kind: 'brand',
      key: `brand-${b.id}`,
      match_score: score,
      distance_km: null,
      ...b,
    });
  }

  results.sort((a, b) => {
    if (b.match_score !== a.match_score) return b.match_score - a.match_score;
    const distA = a.distance_km ?? 9999;
    const distB = b.distance_km ?? 9999;
    if (distA !== distB) return distA - distB;
    return (b.id || 0) - (a.id || 0);
  });

  return res.json({
    success: 1,
    status: 'success',
    data: results,
  });
});

router.get('/merchants/following', authenticate, (req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT m.*, c.name AS category_name,
              (SELECT COUNT(*) FROM coupon_campaigns cc WHERE cc.merchant_id = m.id AND cc.status = 'active' AND cc.valid_until >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) AS active_campaigns_count
       FROM followed_merchants fm
       JOIN merchants m ON m.id = fm.merchant_id
       JOIN users u ON u.id = m.owner_user_id
       LEFT JOIN categories c ON c.id = m.category_id
       WHERE fm.user_id = ? AND m.status = 'approved' AND u.is_active = 1
       ORDER BY fm.created_at DESC`,
    )
    .all(req.user.id);
  return res.json({ success: 1, status: 'success', data: rows });
});

router.get('/merchants/:id', optionalAuth, (req, res) => {
  const db = getDb();
  const { lat, lng } = req.query;
  const merchant = db
    .prepare(
      `SELECT m.*, c.name AS category_name
       FROM merchants m
       JOIN users u ON u.id = m.owner_user_id
       LEFT JOIN categories c ON c.id = m.category_id
       WHERE m.id = ? AND m.status = 'approved' AND u.is_active = 1`,
    )
    .get(req.params.id);

  if (!merchant) {
    return res.status(404).json({
      success: 0,
      status: 'error',
      message: 'Merchant not found',
    });
  }

  const offers = db
    .prepare(
      `SELECT o.*, cc.id AS campaign_id, cc.discount_type, cc.discount_value, cc.min_purchase, cc.max_discount,
              cc.total_limit, cc.issued_count, cc.valid_until
       FROM offers o
       INNER JOIN coupon_campaigns cc ON cc.offer_id = o.id
         AND cc.status = 'active'
         AND (cc.total_limit <= 0 OR cc.issued_count < cc.total_limit)
         AND cc.valid_from <= strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         AND cc.valid_until >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE o.merchant_id = ? AND o.status = 'active'`,
    )
    .all(merchant.id);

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

  let is_following = false;
  if (req.user) {
    is_following = Boolean(
      db
        .prepare('SELECT 1 FROM followed_merchants WHERE user_id = ? AND merchant_id = ?')
        .get(req.user.id, merchant.id),
    );
  }

  const distance_km =
    lat && lng ? haversineDistanceKm(lat, lng, merchant.latitude, merchant.longitude) : null;

  return res.json({
    success: 1,
    status: 'success',
    data: {
      ...merchant,
      distance_km,
      is_following,
      offers,
      reviews,
      rating_summary,
    },
  });
});

router.post('/offers/favorite', authenticate, (req, res) => {
  const { offer_id } = req.body || {};
  if (!offer_id) {
    return res.status(400).json({ success: 0, status: 'error', message: 'offer_id is required' });
  }
  const db = getDb();
  const result = withTransaction(tx => {
    const offerExists = tx
      .prepare("SELECT id FROM offers WHERE id = ? AND status = 'active'")
      .get(offer_id);
    if (!offerExists) {
      return null;
    }
    const exists = tx
      .prepare('SELECT 1 FROM favorite_offers WHERE user_id = ? AND offer_id = ?')
      .get(req.user.id, offer_id);

    if (exists) {
      tx.prepare('DELETE FROM favorite_offers WHERE user_id = ? AND offer_id = ?').run(
        req.user.id,
        offer_id,
      );
      return { is_favorite: false };
    }
    tx.prepare('INSERT OR IGNORE INTO favorite_offers (user_id, offer_id) VALUES (?, ?)').run(
      req.user.id,
      offer_id,
    );
    return { is_favorite: true };
  }, db);

  if (!result) {
    return res.status(404).json({ success: 0, status: 'error', message: 'Offer not found' });
  }
  return res.json({ success: 1, status: 'success', data: result });
});

router.post('/merchants/follow', authenticate, (req, res) => {
  const { merchant_id } = req.body || {};
  if (!merchant_id) {
    return res.status(400).json({ success: 0, status: 'error', message: 'merchant_id is required' });
  }
  const db = getDb();
  const result = withTransaction(tx => {
    const merchantExists = tx
      .prepare("SELECT id FROM merchants WHERE id = ? AND status = 'approved'")
      .get(merchant_id);
    if (!merchantExists) {
      return null;
    }
    const exists = tx
      .prepare('SELECT 1 FROM followed_merchants WHERE user_id = ? AND merchant_id = ?')
      .get(req.user.id, merchant_id);

    if (exists) {
      const del = tx
        .prepare('DELETE FROM followed_merchants WHERE user_id = ? AND merchant_id = ?')
        .run(req.user.id, merchant_id);
      if (del.changes > 0) {
        tx.prepare(
          'UPDATE merchants SET followers_count = MAX(0, followers_count - 1) WHERE id = ?',
        ).run(merchant_id);
      }
      const m = tx.prepare('SELECT followers_count FROM merchants WHERE id = ?').get(merchant_id);
      return { is_following: false, followers_count: m?.followers_count || 0 };
    }

    const ins = tx
      .prepare('INSERT OR IGNORE INTO followed_merchants (user_id, merchant_id) VALUES (?, ?)')
      .run(req.user.id, merchant_id);
    if (ins.changes > 0) {
      tx.prepare('UPDATE merchants SET followers_count = followers_count + 1 WHERE id = ?').run(
        merchant_id,
      );
    }
    const m = tx.prepare('SELECT followers_count FROM merchants WHERE id = ?').get(merchant_id);
    return { is_following: true, followers_count: m?.followers_count || 0 };
  }, db);

  if (!result) {
    return res.status(404).json({ success: 0, status: 'error', message: 'Merchant not found' });
  }
  return res.json({ success: 1, status: 'success', data: result });
});

router.post('/reviews', authenticate, (req, res) => {
  const { merchant_id, rating, comment = '' } = req.body || {};
  const numericRating = Number(rating);
  if (
    !merchant_id ||
    !Number.isInteger(numericRating) ||
    numericRating < 1 ||
    numericRating > 5
  ) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Merchant ID and integer rating (1-5) are required',
    });
  }
  const db = getDb();
  const merchantExists = db
    .prepare("SELECT id FROM merchants WHERE id = ? AND status = 'approved'")
    .get(merchant_id);
  if (!merchantExists) {
    return res.status(404).json({ success: 0, status: 'error', message: 'Merchant not found' });
  }
  const info = db
    .prepare('INSERT INTO reviews (merchant_id, user_id, rating, comment) VALUES (?, ?, ?, ?)')
    .run(merchant_id, req.user.id, numericRating, String(comment).trim());

  const created = db
    .prepare(
      `SELECT r.id, r.user_id, r.rating, r.comment, r.created_at, u.name AS user_name
       FROM reviews r JOIN users u ON u.id = r.user_id WHERE r.id = ?`,
    )
    .get(Number(info.lastInsertRowid));

  return res.status(201).json({
    success: 1,
    status: 'success',
    data: created,
  });
});

router.put('/reviews/:id', authenticate, (req, res) => {
  const { rating, comment = '' } = req.body || {};
  const numericRating = Number(rating);
  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Integer rating (1-5) is required',
    });
  }
  const db = getDb();
  const existing = db.prepare('SELECT id, user_id FROM reviews WHERE id = ?').get(req.params.id);
  if (!existing) {
    return res.status(404).json({ success: 0, status: 'error', message: 'Review not found' });
  }
  if (Number(existing.user_id) !== Number(req.user.id)) {
    return res.status(403).json({ success: 0, status: 'error', message: 'You can only edit your own reviews' });
  }
  db.prepare('UPDATE reviews SET rating = ?, comment = ? WHERE id = ?').run(
    numericRating,
    String(comment).trim(),
    existing.id,
  );
  const updated = db
    .prepare(
      `SELECT r.id, r.user_id, r.rating, r.comment, r.created_at, u.name AS user_name
       FROM reviews r JOIN users u ON u.id = r.user_id WHERE r.id = ?`,
    )
    .get(existing.id);

  return res.json({ success: 1, status: 'success', data: updated });
});

router.delete('/reviews/:id', authenticate, (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT id, user_id FROM reviews WHERE id = ?').get(req.params.id);
  if (!existing) {
    return res.status(404).json({ success: 0, status: 'error', message: 'Review not found' });
  }
  if (Number(existing.user_id) !== Number(req.user.id)) {
    return res.status(403).json({ success: 0, status: 'error', message: 'You can only delete your own reviews' });
  }
  db.prepare('DELETE FROM reviews WHERE id = ?').run(existing.id);
  return res.json({ success: 1, status: 'success', message: 'Review deleted' });
});

router.post('/reports', authenticate, (req, res) => {
  const { offer_id = null, merchant_id = null, reason, details = '' } = req.body || {};
  if (!String(reason || '').trim()) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Reason is required',
    });
  }
  if (!offer_id && !merchant_id) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Either offer_id or merchant_id is required',
    });
  }
  const db = getDb();
  if (offer_id) {
    const offerExists = db.prepare('SELECT id FROM offers WHERE id = ?').get(offer_id);
    if (!offerExists) {
      return res.status(404).json({ success: 0, status: 'error', message: 'Offer not found' });
    }
  }
  if (merchant_id) {
    const merchantExists = db.prepare('SELECT id FROM merchants WHERE id = ?').get(merchant_id);
    if (!merchantExists) {
      return res.status(404).json({ success: 0, status: 'error', message: 'Merchant not found' });
    }
  }
  db.prepare(
    'INSERT INTO reports (reporter_user_id, offer_id, merchant_id, reason, details) VALUES (?, ?, ?, ?, ?)',
  ).run(req.user.id, offer_id, merchant_id, String(reason).trim(), String(details).trim());

  return res.status(201).json({
    success: 1,
    status: 'success',
    message: 'Report submitted',
  });
});

router.get('/brand-offers', (_req, res) => {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const rows = db
    .prepare(
      `SELECT * FROM brand_offers
       WHERE status = 'active'
         AND (valid_from IS NULL OR valid_from = '' OR valid_from <= ?)
         AND (valid_until IS NULL OR valid_until = '' OR valid_until >= ?)
       ORDER BY id DESC`,
    )
    .all(nowIso, nowIso);
  return res.json({
    success: 1,
    status: 'success',
    data: rows,
  });
});

module.exports = router;
