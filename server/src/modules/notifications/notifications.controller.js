import * as notificationsService from './notifications.service.js';

export async function list(req, res) {
  res.json(await notificationsService.listMine(req.user.id));
}

export async function markRead(req, res) {
  await notificationsService.markRead(req.user.id, req.valid.id);
  res.json({ ok: true });
}

export async function markAllRead(req, res) {
  await notificationsService.markAllRead(req.user.id);
  res.json({ ok: true });
}
