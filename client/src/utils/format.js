// Display formats required by UI-5: prices in Pakistani Rupees ("Rs. 1,500") and
// dates as DD/MM/YYYY. Digits stay Latin in every language so numbers, prices and
// phone numbers remain readable; wrap them in the .ltr-nums class inside Urdu text.

const numberFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export function formatPrice(amount) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) return '';
  return `Rs. ${numberFormat.format(Number(amount))}`;
}

export function formatPriceRange(min, max) {
  if (min != null && max != null) return `${formatPrice(min)} – ${numberFormat.format(Number(max))}`;
  return formatPrice(min ?? max);
}

export function formatDate(value) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()}`;
}

export function formatDistance(km) {
  if (km === null || km === undefined) return '';
  return `${Number(km).toFixed(1)} km`;
}

export function formatRating(value) {
  return Number(value ?? 0).toFixed(1);
}

// 03001234567 -> 0300-1234567
export function formatPhone(phone) {
  const digits = String(phone ?? '').replace(/\D/g, '');
  return digits.length === 11 ? `${digits.slice(0, 4)}-${digits.slice(4)}` : String(phone ?? '');
}

// Initials for avatar placeholders: "Muhammad Asif" -> "MA"
export function initials(name) {
  return String(name ?? '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}
