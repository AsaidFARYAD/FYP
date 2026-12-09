import * as categoriesService from './categories.service.js';

export async function listPublic(req, res) {
  res.json({ categories: await categoriesService.listActive(req.valid) });
}

export async function listForAdmin(req, res) {
  res.json({ categories: await categoriesService.listAll(req.valid) });
}

export async function create(req, res) {
  const category = await categoriesService.create(req.user.id, req.valid);
  res.status(201).json({ category });
}

export async function update(req, res) {
  const { id, ...changes } = req.valid;
  const category = await categoriesService.update(req.user.id, id, changes);
  res.json({ category });
}

export async function merge(req, res) {
  const { id, ...data } = req.valid;
  res.json({ merged: await categoriesService.merge(req.user.id, id, data) });
}
