// Shop form checks and links (FR-5.1, FR-5.3, FR-5.5, D-62, D-67) follow the server rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DAYS, timingsToForm, formToTimings, shopToForm, formToShop, validateShop, validateItem, validatePromotion,
  whatsappNumber, contactLinks,
} from '../../src/utils/shops.js';

const form = (over = {}) => ({ ...shopToForm(null), name: 'Ali Electric Store', categoryId: 'c1', ...over });

test('opening times: a day that is not ticked is closed and not sent', () => {
  const rows = timingsToForm([{ day: 'mon', open: '09:00', close: '21:00' }]);
  assert.equal(rows.length, 7);
  assert.deepEqual(rows.map((r) => r.day), DAYS);
  assert.equal(rows[0].isOpen, true);
  assert.equal(rows[1].isOpen, false);
  assert.deepEqual(formToTimings(rows), [{ day: 'mon', open: '09:00', close: '21:00' }]);
});

test('a complete shop has no errors and empty fields are left out of the request', () => {
  assert.deepEqual(validateShop(form()), {});
  const body = formToShop(form({ phone: ' ', description: '' }));
  assert.equal(body.phone, undefined);
  assert.equal(body.description, undefined);
  assert.deepEqual(body.timings, []);
});

test('bad shop fields are reported', () => {
  const rows = timingsToForm([{ day: 'tue', open: '10:00', close: '10:00' }]);
  const errors = validateShop(form({ name: 'A', categoryId: '', phone: '12345', whatsapp: '0300', timings: rows }));
  assert.deepEqual(Object.keys(errors).sort(), ['categoryId', 'name', 'phone', 'timings', 'whatsapp']);
});

test('past-midnight hours are allowed (D-62)', () => {
  const rows = timingsToForm([{ day: 'fri', open: '18:00', close: '02:00' }]);
  assert.deepEqual(validateShop(form({ timings: rows })), {});
});

test('catalogue item and promotion checks', () => {
  assert.deepEqual(validateItem({ name: 'Fan', price: '8500' }), {});
  assert.deepEqual(validateItem({ name: 'Fan', price: '' }), {});
  assert.deepEqual(Object.keys(validateItem({ name: ' ', price: '-1' })).sort(), ['name', 'price']);
  const today = new Date(2026, 11, 9, 12);
  assert.deepEqual(validatePromotion({ title: '10% off', endDate: '2026-12-09' }, today), {}, 'today still counts');
  assert.ok(validatePromotion({ title: '10% off', endDate: '2026-12-08' }, today).endDate);
  assert.ok(validatePromotion({ title: 'x', endDate: '' }, today).title);
});

test('WhatsApp, call and directions links (FR-5.5)', () => {
  assert.equal(whatsappNumber('03001234567'), '923001234567');
  assert.equal(whatsappNumber('12345'), null);
  const links = contactLinks({ phone: '03001234567', whatsapp: '03111234567', location: { lat: 30.045, lng: 72.35 } });
  assert.equal(links.call, 'tel:03001234567');
  assert.equal(links.whatsapp, 'https://wa.me/923111234567');
  assert.equal(links.directions, 'https://www.openstreetmap.org/directions?route=%3B30.045%2C72.35');
  assert.deepEqual(contactLinks({}), { call: null, whatsapp: null, directions: null });
});
