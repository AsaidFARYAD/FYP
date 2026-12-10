// Controllers of /api/admin/* (SDD Table 4.2). Each one reads req.valid, calls a
// service and sends JSON; the rules live in the services.
import * as approvals from './approvals.service.js';
import * as moderation from './moderation.service.js';
import * as accounts from './accounts.service.js';
import * as stats from './stats.service.js';
import * as model from './model.service.js';
import * as settings from './settings.service.js';
import * as serviceRequests from './serviceRequests.service.js';

export async function listVerifications(req, res) {
  res.json(await approvals.listVerifications(req.valid));
}

// The CNIC picture itself (SEC-5): never cached by the browser.
export async function cnicImage(req, res) {
  const { absolute, contentType } = await approvals.cnicFile(req.valid.id, req.valid.side);
  res.set({ 'Content-Type': contentType, 'Cache-Control': 'no-store' });
  res.sendFile(absolute);
}

export async function decideVerification(req, res) {
  const { id, ...data } = req.valid;
  res.json({ verification: await approvals.decideVerification(req.user.id, id, data) });
}

export async function listServiceRequests(req, res) {
  res.json(await serviceRequests.listServiceRequests());
}

export async function decideServiceRequest(req, res) {
  const { id, ...data } = req.valid;
  res.json({ request: await serviceRequests.decideServiceRequest(req.user.id, id, data) });
}

export async function listShops(req, res) {
  res.json(await approvals.listShops(req.valid));
}

export async function decideShop(req, res) {
  const { id, ...data } = req.valid;
  res.json({ shop: await approvals.decideShop(req.user.id, id, data) });
}

export async function listReports(req, res) {
  res.json(await moderation.listReports(req.valid));
}

export async function decideReport(req, res) {
  const { id, ...data } = req.valid;
  res.json({ report: await moderation.decideReport(req.user.id, id, data) });
}

export async function setContentHidden(req, res) {
  const { type, id, action, reason } = req.valid;
  res.json({ content: await moderation.setContentHidden(req.user.id, type, id, { hidden: action === 'hide', reason }) });
}

export async function listUsers(req, res) {
  res.json(await accounts.listUsers(req.valid));
}

export async function userAction(req, res) {
  const { id, action, reason } = req.valid;
  res.json({ user: await accounts.applyAccountAction(req.user.id, id, { action, reason }) });
}

export async function getStats(req, res) {
  res.json({ stats: await stats.getStats() });
}

export async function getModel(req, res) {
  res.json(await model.getModelInfo());
}

export async function retrain(req, res) {
  res.json({ result: await model.retrain(req.user.id) });
}

export async function getSettings(req, res) {
  res.json({ settings: await settings.getSettings() });
}

export async function saveSettings(req, res) {
  res.json({ settings: await settings.saveSettings(req.user.id, req.valid) });
}

export async function listLogs(req, res) {
  res.json(await settings.listLogs(req.valid));
}
