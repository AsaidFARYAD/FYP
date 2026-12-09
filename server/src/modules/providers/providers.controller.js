import { ApiError } from '../../utils/ApiError.js';
import * as providersService from './providers.service.js';
import { monthlySummary } from './monthlySummary.service.js';

export async function getMine(req, res) {
  res.json({ profile: await providersService.getOwnProfile(req.user.id) });
}

export async function saveMine(req, res) {
  res.json({ profile: await providersService.saveOwnProfile(req.user.id, req.valid) });
}

export async function setAvailability(req, res) {
  res.json({ profile: await providersService.setAvailability(req.user.id, req.valid.availability) });
}

export async function getPublic(req, res) {
  res.json({ profile: await providersService.getPublicProfile(req.valid.id) });
}

export async function uploadPhoto(req, res) {
  const [photo] = req.files?.photo ?? [];
  if (!photo) throw ApiError.badRequest('Choose a photo.', { photo: 'Choose a photo.' });
  res.json({ profile: await providersService.setProfilePhoto(req.user.id, photo) });
}

export async function uploadWorkPhotos(req, res) {
  const photos = req.files?.photos ?? [];
  if (photos.length === 0) throw ApiError.badRequest('Choose at least one photo.', { photos: 'Choose at least one photo.' });
  res.json({ profile: await providersService.addWorkPhotos(req.user.id, photos) });
}

export async function deleteWorkPhoto(req, res) {
  res.json({ profile: await providersService.removeWorkPhoto(req.user.id, req.valid.fileName) });
}

export async function requestVerification(req, res) {
  const [cnicFront] = req.files?.cnicFront ?? [];
  const [cnicBack] = req.files?.cnicBack ?? [];
  if (!cnicFront || !cnicBack) {
    const errors = {};
    if (!cnicFront) errors.cnicFront = 'Add the front of your CNIC.';
    if (!cnicBack) errors.cnicBack = 'Add the back of your CNIC.';
    throw ApiError.badRequest('Both sides of the CNIC are needed.', errors);
  }
  const verification = await providersService.requestVerification(req.user.id, { cnicFront, cnicBack });
  res.status(202).json({ verification }); // 202: waiting for the administrator (Figure 4.14)
}

export async function summary(req, res) {
  res.json({ summary: await monthlySummary(req.user.id) });
}
