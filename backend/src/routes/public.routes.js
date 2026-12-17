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
  const rawLat = String(req.query.lat ?? '').trim();
  const rawLng = String(req.query.lng ?? '').trim();
  const lat = Number(rawLat);
  const lng = Number(rawLng);
  if (
    !rawLat ||
    !rawLng ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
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

// OpenStreetMap (Photon + Nominatim) free store address lookup & geocoding (no API key required)
function formatPhotonAddress(props = {}) {
  const streetPart =
    props.housenumber && props.street
      ? `${props.housenumber} ${props.street}`
      : props.street;
  const parts = [
    props.name,
    streetPart,
    props.suburb || props.district || props.locality,
    props.city || props.county || props.state,
    props.postcode,
  ].filter(Boolean);
  // Deduplicate adjacent identical segments
  const unique = [];
  for (const part of parts) {
    if (unique[unique.length - 1] !== part) unique.push(part);
  }
  return unique.join(', ');
}

async function fetchOsmJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'LocaljiApp/1.0' },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`OpenStreetMap returned HTTP ${response.status}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

router.get('/places/autocomplete', async (req, res) => {
  const input = String(req.query.input || '').trim();
  const city = String(req.query.city || '').trim();
  if (input.length < 2) {
    return res.json({ success: 1, status: 'success', configured: true, data: [] });
  }
  try {
    const queryText = city ? `${input}, ${city}` : input;
    const url =
      `https://photon.komoot.io/api/?q=${encodeURIComponent(queryText)}` +
      `&limit=12&lang=en&lat=20.5937&lon=78.9629`;
    const payload = await fetchOsmJson(url);
    const features = Array.isArray(payload?.features) ? payload.features : [];
    const cityLower = city.toLowerCase();
    const indianFeatures = features.filter(
      f => !f.properties?.countrycode || f.properties.countrycode.toUpperCase() === 'IN',
    );
    const cityFiltered = !cityLower
      ? indianFeatures
      : indianFeatures.filter(f => {
          const p = f.properties || {};
          const candidates = [
            p.city,
            p.county,
            p.district,
            p.state_district,
            p.locality,
            p.state,
            p.name,
          ]
            .filter(Boolean)
            .map(s => String(s).toLowerCase());
          return candidates.some(c => c.includes(cityLower) || cityLower.includes(c));
        });
    const matchedFeatures = cityFiltered.length > 0 ? cityFiltered : indianFeatures;
    const predictions = matchedFeatures
      .slice(0, 6)
      .map(f => {
        const p = f.properties || {};
        const coords = f.geometry?.coordinates || [];
        const fullAddr = formatPhotonAddress(p);
        const mainText = p.name || p.street || fullAddr.split(',')[0] || input;
        const secondaryParts = [p.street, p.suburb || p.locality, p.city || p.state].filter(
          x => x && x !== mainText,
        );
        const osmType = (p.osm_type || 'N').toUpperCase();
        return {
          place_id: `${osmType}${p.osm_id || ''}`,
          description: fullAddr || mainText,
          main_text: mainText,
          secondary_text: secondaryParts.join(', '),
          address: fullAddr || mainText,
          city: p.city || p.county || p.state || city || '',
          latitude: typeof coords[1] === 'number' ? coords[1] : null,
          longitude: typeof coords[0] === 'number' ? coords[0] : null,
        };
      });
    return res.json({ success: 1, status: 'success', configured: true, data: predictions });
  } catch (err) {
    return res.json({
      success: 1,
      status: 'success',
      configured: true,
      data: [],
      message: `OpenStreetMap lookup unavailable (${err.message}). You can enter landmark & address manually.`,
    });
  }
});

router.get('/places/details', async (req, res) => {
  const placeId = String(req.query.place_id || '').trim();
  if (!placeId) {
    return res.status(400).json({ success: 0, status: 'error', message: 'place_id is required' });
  }
  try {
    const url =
      `https://nominatim.openstreetmap.org/lookup?osm_ids=${encodeURIComponent(placeId)}&format=json&addressdetails=1`;
    const rows = await fetchOsmJson(url);
    const r = Array.isArray(rows) ? rows[0] : null;
    if (!r) {
      return res.status(404).json({
        success: 0,
        status: 'error',
        message: 'Place details not found on OpenStreetMap',
      });
    }
    const addr = r.address || {};
    return res.json({
      success: 1,
      status: 'success',
      data: {
        place_id: placeId,
        name: r.name || addr.amenity || addr.shop || '',
        address: r.display_name || '',
        city: addr.city || addr.town || addr.state_district || addr.state || '',
        latitude: r.lat ? Number(r.lat) : null,
        longitude: r.lon ? Number(r.lon) : null,
      },
    });
  } catch (err) {
    return res.status(502).json({
      success: 0,
      status: 'error',
      message: `Failed to fetch OpenStreetMap details: ${err.message}`,
    });
  }
});

router.get('/places/geocode', async (req, res) => {
  const address = String(req.query.address || '').trim();
  if (!address) {
    return res.status(400).json({ success: 0, status: 'error', message: 'address is required' });
  }
  try {
    const url =
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&countrycodes=in&format=json&limit=1`;
    const rows = await fetchOsmJson(url);
    const first = Array.isArray(rows) ? rows[0] : null;
    if (!first) {
      return res.json({ success: 1, status: 'success', configured: true, data: null });
    }
    return res.json({
      success: 1,
      status: 'success',
      configured: true,
      data: {
        address: first.display_name,
        latitude: first.lat ? Number(first.lat) : null,
        longitude: first.lon ? Number(first.lon) : null,
      },
    });
  } catch (err) {
    return res.status(502).json({
      success: 0,
      status: 'error',
      message: `Failed to geocode address: ${err.message}`,
    });
  }
});

router.get('/places/reverse', async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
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
  try {
    const url =
      `https://nominatim.openstreetmap.org/reverse?lat=${encodeURIComponent(lat)}` +
      `&lon=${encodeURIComponent(lng)}&zoom=18&format=json&addressdetails=1`;
    const r = await fetchOsmJson(url);
    const addr = r?.address || {};
    const roadPart = [addr.house_number, addr.road].filter(Boolean).join(' ');
    const areaPart = addr.neighbourhood || addr.suburb || addr.residential || addr.quarter;
    const cityName =
      addr.city || addr.town || addr.village || addr.municipality || addr.state_district || '';
    const parts = [
      addr.amenity || addr.shop || addr.building || '',
      roadPart,
      areaPart,
      cityName,
      addr.state,
      addr.postcode,
    ].filter(Boolean);
    const uniqueParts = [];
    for (const part of parts) {
      if (uniqueParts[uniqueParts.length - 1] !== part) uniqueParts.push(part);
    }
    const landmark = addr.amenity || addr.shop || areaPart || '';
    return res.json({
      success: 1,
      status: 'success',
      data: {
        address: uniqueParts.join(', ') || r?.display_name || '',
        city: cityName,
        landmark,
        latitude: lat,
        longitude: lng,
      },
    });
  } catch (err) {
    return res.status(502).json({
      success: 0,
      status: 'error',
      message: `Failed to reverse geocode coordinates: ${err.message}`,
    });
  }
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
