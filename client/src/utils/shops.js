// Shop form rules and links (FR-5.1 to FR-5.5, D-62, D-67). The checks follow the
// server's rules in server/src/validators/shop.validators.js.
import { PHONE_REGEX } from './validation.js';

export const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
export const MAX_SHOP_PHOTOS = 6; // D-66
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

// ---- Opening times: the form has one row per day; an unticked day is closed (D-62) ----
export function timingsToForm(timings = []) {
  return DAYS.map((day) => {
    const t = timings.find((x) => x.day === day);
    return { day, isOpen: Boolean(t), open: t?.open ?? '09:00', close: t?.close ?? '21:00' };
  });
}
export const formToTimings = (rows) => rows.filter((r) => r.isOpen).map(({ day, open, close }) => ({ day, open, close }));

export function shopToForm(shop) {
  return {
    name: shop?.name ?? '',
    categoryId: shop?.category?.id ?? '',
    description: shop?.description ?? '',
    address: shop?.address ?? '',
    location: shop?.location ?? null,
    phone: shop?.phone ?? '',
    whatsapp: shop?.whatsapp ?? '',
    timings: timingsToForm(shop?.timings),
  };
}

export function formToShop(form) {
  const text = (v) => v.trim() || undefined;
  return {
    name: form.name.trim(),
    categoryId: form.categoryId,
    description: text(form.description),
    address: text(form.address),
    location: form.location ?? undefined,
    phone: text(form.phone),
    whatsapp: text(form.whatsapp),
    timings: formToTimings(form.timings),
  };
}

// Returns { field: translationKey }.
export function validateShop(form) {
  const errors = {};
  const name = form.name.trim();
  if (name.length < 2 || name.length > 80) errors.name = 'shopForm.errors.name';
  if (!form.categoryId) errors.categoryId = 'shopForm.errors.category';
  if (form.description.length > 500) errors.description = 'shopForm.errors.description';
  if (form.address.length > 200) errors.address = 'shopForm.errors.address';
  if (form.phone.trim() && !PHONE_REGEX.test(form.phone.trim())) errors.phone = 'auth.errors.phoneInvalid';
  if (form.whatsapp.trim() && !PHONE_REGEX.test(form.whatsapp.trim())) errors.whatsapp = 'auth.errors.phoneInvalid';
  const badDay = form.timings.find((r) => r.isOpen && (!TIME.test(r.open) || !TIME.test(r.close) || r.open === r.close));
  if (badDay) errors.timings = 'shopForm.errors.timings';
  return errors;
}

// ---- Catalogue items and promotions ----
export function validateItem({ name, price }) {
  const errors = {};
  if (!name.trim() || name.trim().length > 80) errors.name = 'catalogue.errors.name';
  const n = Number(price);
  if (price !== '' && (!Number.isInteger(n) || n < 0 || n > 10000000)) errors.price = 'catalogue.errors.price';
  return errors;
}

export function validatePromotion({ title, endDate }, today = new Date()) {
  const errors = {};
  if (title.trim().length < 2 || title.trim().length > 120) errors.title = 'promotions.errors.title';
  // The offer runs to the end of the chosen day.
  const end = endDate ? new Date(`${endDate}T23:59:59`) : null;
  if (!end || Number.isNaN(end.getTime()) || end <= today) errors.endDate = 'promotions.errors.endDate';
  return errors;
}
export const promotionEnd = (endDate) => new Date(`${endDate}T23:59:59`).toISOString();

// ---- One-click links (FR-5.5, D-67) ----
// 03001234567 -> 923001234567 (WhatsApp needs the country code, without + or 0).
export const whatsappNumber = (phone) => (PHONE_REGEX.test(phone ?? '') ? `92${phone.slice(1)}` : null);

export function contactLinks(shop) {
  return {
    call: shop.phone ? `tel:${shop.phone}` : null,
    whatsapp: whatsappNumber(shop.whatsapp) ? `https://wa.me/${whatsappNumber(shop.whatsapp)}` : null,
    directions: shop.location
      ? `https://www.openstreetmap.org/directions?route=%3B${shop.location.lat}%2C${shop.location.lng}`
      : null,
  };
}
