const toRad = deg => (deg * Math.PI) / 180;

export const haversineKm = (lat1, lon1, lat2, lon2) => {
  const a1 = Number(lat1);
  const o1 = Number(lon1);
  const a2 = Number(lat2);
  const o2 = Number(lon2);
  if ([a1, o1, a2, o2].some(Number.isNaN)) {
    return null;
  }
  const R = 6371;
  const dLat = toRad(a2 - a1);
  const dLon = toRad(o2 - o1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(a1)) * Math.cos(toRad(a2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
};

export const findNearestCity = (lat, lng, cities = []) => {
  if (!Array.isArray(cities) || cities.length === 0) {
    return null;
  }
  let nearest = null;
  let minDistance = Infinity;
  for (const city of cities) {
    const dist = haversineKm(lat, lng, city.latitude, city.longitude);
    if (dist !== null && dist < minDistance) {
      minDistance = dist;
      nearest = city;
    }
  }
  if (!nearest) return null;
  return {
    ...nearest,
    distance_km: minDistance,
    matched: minDistance <= 150,
  };
};
