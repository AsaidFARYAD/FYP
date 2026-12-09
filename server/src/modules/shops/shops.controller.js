import { ApiError } from '../../utils/ApiError.js';
import * as shops from './shops.service.js';

export async function getMine(req, res) {
  res.json({ shop: await shops.getOwnShop(req.user.id) });
}

export async function create(req, res) {
  res.status(201).json({ shop: await shops.createShop(req.user.id, req.valid) });
}

export async function updateMine(req, res) {
  res.json({ shop: await shops.updateShop(req.user.id, req.valid) });
}

export async function uploadLogo(req, res) {
  const [logo] = req.files?.logo ?? [];
  if (!logo) throw ApiError.badRequest('Choose a logo.', { logo: 'Choose a logo.' });
  res.json({ shop: await shops.setLogo(req.user.id, logo) });
}

export async function uploadPhotos(req, res) {
  const photos = req.files?.photos ?? [];
  if (photos.length === 0) throw ApiError.badRequest('Choose at least one photo.', { photos: 'Choose at least one photo.' });
  res.json({ shop: await shops.addPhotos(req.user.id, photos) });
}

export async function deletePhoto(req, res) {
  res.json({ shop: await shops.removePhoto(req.user.id, req.valid.fileName) });
}

export async function addPromotion(req, res) {
  res.status(201).json({ shop: await shops.addPromotion(req.user.id, req.valid) });
}

export async function deletePromotion(req, res) {
  res.json({ shop: await shops.removePromotion(req.user.id, req.valid.promotionId) });
}

export async function getPublic(req, res) {
  res.json({ shop: await shops.getPublicShop(req.valid.id) });
}

export async function listItems(req, res) {
  res.json({ items: await shops.listPublicItems(req.valid.id) });
}

export async function addItem(req, res) {
  const [picture] = req.files?.picture ?? [];
  res.status(201).json({ item: await shops.addItem(req.user.id, req.valid.id, req.valid, picture) });
}

export async function updateItem(req, res) {
  const [picture] = req.files?.picture ?? [];
  res.json({ item: await shops.updateItem(req.user.id, req.valid.id, req.valid.itemId, req.valid, picture) });
}

export async function deleteItem(req, res) {
  await shops.removeItem(req.user.id, req.valid.id, req.valid.itemId);
  res.status(204).end();
}
