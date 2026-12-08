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
