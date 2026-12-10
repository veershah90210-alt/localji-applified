const express = require('express');
const { getDb } = require('../db/connection');
const { authenticate } = require('../middleware/auth');
const env = require('../config/env');
const {
  fetchAllIndianCitiesFromApi,
  searchIndianCitiesNominatim,
  reverseGeocodeCity,
  findNearestFromDb,
} = require('../services/cityService');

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

router.get('/cities', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const db = getDb();

  // In non-test mode, fetch dynamically from external Indian cities APIs and cache in SQLite
  if (env.nodeEnv !== 'test') {
    try {
      if (q.length >= 2) {
        const nominatimMatches = await searchIndianCitiesNominatim(q);
        const upsert = db.prepare(
          'INSERT OR IGNORE INTO cities (name, state, latitude, longitude) VALUES (?, ?, ?, ?)',
        );
        for (const c of nominatimMatches) {
          upsert.run(c.name, c.state, c.latitude, c.longitude);
        }
        if (nominatimMatches.length > 0) {
          return res.json({
            success: 1,
            status: 'success',
            data: nominatimMatches.map((c, idx) => ({ id: idx + 1, ...c })),
          });
        }
      }

      const apiCities = await fetchAllIndianCitiesFromApi();
      const filtered = q
        ? apiCities.filter(name => name.toLowerCase().includes(q.toLowerCase()))
        : apiCities;

      if (filtered.length > 0) {
        const dbLookup = db.prepare('SELECT id, name, state, latitude, longitude FROM cities WHERE LOWER(name) = LOWER(?)');
        const list = filtered.slice(0, 100).map((name, idx) => {
          const cached = dbLookup.get(name);
          return (
            cached || {
              id: idx + 1000,
              name,
              state: 'India',
              latitude: 20.5937,
              longitude: 78.9629,
            }
          );
        });
        return res.json({
          success: 1,
          status: 'success',
          data: list,
        });
      }
    } catch (err) {
      console.log('External city API fallback to DB:', err.message);
    }
  }

  let rows = db
    .prepare('SELECT id, name, state, latitude, longitude FROM cities ORDER BY name ASC')
    .all();
  if (q) {
    rows = rows.filter(
      r =>
        r.name.toLowerCase().includes(q.toLowerCase()) ||
        (r.state || '').toLowerCase().includes(q.toLowerCase()),
    );
  }
  return res.json({
    success: 1,
    status: 'success',
    data: rows,
  });
});

router.get('/location/resolve', async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (
    Number.isNaN(lat) ||
    Number.isNaN(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return res.status(400).json({
      success: 0,
      status: 'error',
      message: 'Valid lat and lng query parameters are required',
    });
  }

  const db = getDb();

  if (env.nodeEnv !== 'test') {
    try {
      const geo = await reverseGeocodeCity(lat, lng);
      if (geo.inIndia && geo.city) {
        db.prepare(
          'INSERT OR IGNORE INTO cities (name, state, latitude, longitude) VALUES (?, ?, ?, ?)',
        ).run(geo.city, geo.state || 'India', lat, lng);

        return res.json({
          success: 1,
          status: 'success',
          data: {
            matched: true,
            distance_km: 0,
            city: geo.city,
            state: geo.state,
            latitude: lat,
            longitude: lng,
          },
        });
      }
      return res.json({
        success: 1,
        status: 'success',
        data: {
          matched: false,
          distance_km: null,
          city: 'Nearby (GPS)',
          state: geo.state || '',
          latitude: lat,
          longitude: lng,
        },
      });
    } catch (err) {
      console.log('Reverse geocode fallback to DB:', err.message);
    }
  }

  const { nearest, minDistance } = findNearestFromDb(db, lat, lng);
  const matched = Boolean(nearest && minDistance <= 150);
  return res.json({
    success: 1,
    status: 'success',
    data: {
      matched,
      distance_km: nearest ? minDistance : null,
      city: matched ? nearest.name : 'Nearby (GPS)',
      state: matched ? nearest.state : '',
      latitude: lat,
      longitude: lng,
    },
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
