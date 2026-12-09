import * as reviews from './reviews.service.js';

export async function create(req, res) {
  res.status(201).json({ review: await reviews.createReview(req.user, req.valid) });
}

export async function update(req, res) {
  res.json({ review: await reviews.updateReview(req.user, req.valid.id, req.valid) });
}

export async function reply(req, res) {
  res.json({ review: await reviews.replyToReview(req.user, req.valid.id, req.valid.text) });
}

export async function list(req, res) {
  res.json(await reviews.listReviews(req.valid));
}

export async function received(req, res) {
  res.json(await reviews.listReceived(req.user, req.valid.page));
}

export async function mine(req, res) {
  res.json({ review: await reviews.getMyReview(req.user, req.valid) });
}
