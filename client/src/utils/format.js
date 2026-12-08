// Display formats from SDD UI-5: dates as DD/MM/YYYY and prices in Pakistani Rupees (Rs.).
// Digits stay Western (0-9) in every language, so prices read the same in Urdu and Hindi.

export function formatPrice(amount) {
  if (!Number.isFinite(amount)) return '';
  return `Rs. ${Math.round(amount).toLocaleString('en-US')}`;
}

export function formatDate(value) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()}`;
}

export function formatDistance(km) {
  if (!Number.isFinite(km) || km < 0) return '';
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}

// Category names: Urdu UI uses nameUrdu when it exists; English and Hindi use name (D-15).
export function categoryName(category, language) {
  if (!category) return '';
  return language === 'ur' && category.nameUrdu ? category.nameUrdu : category.name;
}

// Date and time as DD/MM/YYYY HH:mm (24-hour clock), for job times and history.
export function formatDateTime(value) {
  const day = formatDate(value);
  if (!day) return '';
  const d = new Date(value);
  return `${day} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

// A job's budget range (FR-3.1): "Rs. 500 – Rs. 1,500", or one side only.
export function formatBudget(min, max) {
  if (min != null && max != null) return `${formatPrice(min)} – ${formatPrice(max)}`;
  if (min != null) return `≥ ${formatPrice(min)}`;
  if (max != null) return `≤ ${formatPrice(max)}`;
  return '';
}
