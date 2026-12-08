// Converts between the { lat, lng } the React app sends and the GeoJSON Point that
// MongoDB stores. GeoJSON puts longitude first: [lng, lat].
export function toGeoPoint({ lat, lng }) {
  return { type: 'Point', coordinates: [Number(lng), Number(lat)] };
}

export function fromGeoPoint(point) {
  if (!point?.coordinates) return null;
  const [lng, lat] = point.coordinates;
  return { lat, lng };
}

// Escapes a user's text so it is searched literally, not run as a regular expression.
export function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Straight-line distance in km between two GeoJSON points (haversine formula).
// Used to show how far a provider is from a job when comparing offers (FR-3.3).
export function distanceKm(a, b) {
  if (!a?.coordinates || !b?.coordinates) return null;
  const [lng1, lat1] = a.coordinates;
  const [lng2, lat2] = b.coordinates;
  const rad = (deg) => (deg * Math.PI) / 180;
  const h = Math.sin(rad(lat2 - lat1) / 2) ** 2
    + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)) * 10) / 10; // one decimal place
}
