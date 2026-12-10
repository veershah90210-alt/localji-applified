const { haversineDistanceKm } = require('../utils/geo');

let allIndiaCitiesCache = null;

async function fetchWithTimeout(url, options = {}, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchAllIndianCitiesFromApi() {
  if (allIndiaCitiesCache && allIndiaCitiesCache.length > 0) {
    return allIndiaCitiesCache;
  }
  const res = await fetchWithTimeout(
    'https://countriesnow.space/api/v0.1/countries/cities',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ country: 'India' }),
    },
    6000,
  );
  if (!res.ok) {
    throw new Error(`CountriesNow API returned ${res.status}`);
  }
  const json = await res.json();
  if (!json?.error && Array.isArray(json?.data)) {
    allIndiaCitiesCache = json.data
      .filter(Boolean)
      .map(name => String(name).trim());
    return allIndiaCitiesCache;
  }
  return [];
}

async function searchIndianCitiesNominatim(query) {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
    query,
  )}&countrycodes=in&featuretype=city&format=json&addressdetails=1&limit=15`;
  const res = await fetchWithTimeout(
    url,
    {
      headers: {
        'User-Agent': 'LocaljiApp/1.0 (hyperlocal-deals)',
        Accept: 'application/json',
      },
    },
    4500,
  );
  if (!res.ok) {
    throw new Error(`Nominatim search returned ${res.status}`);
  }
  const items = await res.json();
  if (!Array.isArray(items)) return [];

  const seen = new Set();
  const results = [];
  for (const item of items) {
    const addr = item.address || {};
    const cityName =
      addr.city || addr.town || addr.village || addr.state_district || item.name;
    const state = addr.state || 'India';
    const lat = Number(item.lat);
    const lng = Number(item.lon);
    if (!cityName || Number.isNaN(lat) || Number.isNaN(lng)) continue;
    const key = `${cityName.toLowerCase()}|${state.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    results.push({ name: cityName, state, latitude: lat, longitude: lng });
  }
  return results;
}

async function reverseGeocodeCity(lat, lng) {
  const url = `https://nominatim.openstreetmap.org/reverse?lat=${encodeURIComponent(
    lat,
  )}&lon=${encodeURIComponent(lng)}&format=json&addressdetails=1`;
  const res = await fetchWithTimeout(
    url,
    {
      headers: {
        'User-Agent': 'LocaljiApp/1.0 (hyperlocal-deals)',
        Accept: 'application/json',
      },
    },
    4500,
  );
  if (!res.ok) {
    throw new Error(`Nominatim reverse returned ${res.status}`);
  }
  const data = await res.json();
  const addr = data?.address || {};
  const countryCode = String(addr.country_code || '').toLowerCase();
  const cityName =
    addr.city || addr.town || addr.village || addr.municipality || addr.state_district;
  const state = addr.state || '';

  return {
    inIndia: countryCode === 'in',
    city: cityName || null,
    state,
  };
}

function findNearestFromDb(db, lat, lng) {
  const cities = db.prepare('SELECT id, name, state, latitude, longitude FROM cities').all();
  let nearest = null;
  let minDistance = Infinity;
  for (const city of cities) {
    const dist = haversineDistanceKm(lat, lng, city.latitude, city.longitude);
    if (dist !== null && dist < minDistance) {
      minDistance = dist;
      nearest = city;
    }
  }
  return { nearest, minDistance };
}

module.exports = {
  fetchAllIndianCitiesFromApi,
  searchIndianCitiesNominatim,
  reverseGeocodeCity,
  findNearestFromDb,
};
