// Ratings and reviews (FR-7.1 to FR-7.5, BR-2, BR-3, D-58, D-59, D-65).
//
// Provider review: only the job's customer, once per job (unique jobId index), within
//   reviewWindowDays (14) of confirmedAt. It can be edited inside the same window.
// Shop review: any member except the owner, once per Approved shop (checked here),
//   editable at any time.
// The provider or shop owner may reply once to each review (FR-7.5).
// Text with an abusive word is refused and nothing is saved (FR-7.4).
// After every change the stored average and count are worked out again from the
// visible reviews; search and ranking turn them into Bayesian ratings (BR-3).
import mongoose from 'mongoose';
import { Review, JobRequest, ProviderProfile, Shop, Setting, User } from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { JOB_STATUS, NOTIFICATION_TYPE, REVIEW_STATUS, REVIEW_TARGET, ROLES } from '../../constants/enums.js';
import { isJobOwner } from '../../policies/jobPolicy.js';
import { notify } from '../notifications/notifications.service.js';
import { findPublicShop } from '../shops/shops.service.js';
import { containsAbusiveWord } from './abusiveWords.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const PAGE_SIZE = 20;

const abusive = (field) =>
  ApiError.badRequest('Please remove offensive words and try again.', { [field]: 'Please remove offensive words.' });

async function reviewWindowDays() {
  const s = await Setting.findOne().select('reviewWindowDays').lean();
  return s?.reviewWindowDays ?? 14;
}

// BR-2: the window starts when the job is confirmed (D-58).
async function assertInsideWindow(job) {
  const days = await reviewWindowDays();
  if (!job.confirmedAt || Date.now() - job.confirmedAt.getTime() > days * DAY_MS) {
    throw ApiError.conflict(`Reviews can be written within ${days} days of the job being confirmed.`);
  }
}

export function reviewView(review, reviewer) {
  return {
    id: String(review._id),
    targetType: review.targetType,
    rating: review.rating,
    comment: review.comment ?? '',
    reviewerName: reviewer?.name ?? '',
    reply: review.reply?.text ? { text: review.reply.text, at: review.reply.at } : null,
    createdAt: review.createdAt,
    updatedAt: review.updatedAt,
  };
}

// Recalculates ratingAvg and ratingCount of the provider or shop from visible reviews.
export async function refreshRating(review) {
  const isProvider = review.targetType === REVIEW_TARGET.PROVIDER;
  const key = isProvider ? 'providerId' : 'shopId';
  const id = new mongoose.Types.ObjectId(String(review[key]));
  const [row] = await Review.aggregate([
    { $match: { [key]: id, status: REVIEW_STATUS.VISIBLE } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  const set = { ratingAvg: row ? Math.round(row.avg * 100) / 100 : 0, ratingCount: row?.count ?? 0 };
  if (isProvider) await ProviderProfile.updateOne({ userId: id }, { $set: set });
  else await Shop.updateOne({ _id: id }, { $set: set });
}

// ---- POST /api/reviews ----

async function reviewProvider(user, { jobId, rating, comment }) {
  if (user.role !== ROLES.USER) throw ApiError.forbidden('Only the customer of the job can review the provider.');
  const job = await JobRequest.findById(jobId).lean();
  if (!job || !isJobOwner(job, user.id)) throw ApiError.notFound('Job not found.');
  if (job.status !== JOB_STATUS.COMPLETED || !job.confirmedAt) throw ApiError.conflict('You can review the provider after the job is confirmed as completed.');
  await assertInsideWindow(job);
  try {
    const review = await Review.create({
      reviewerId: user.id, targetType: REVIEW_TARGET.PROVIDER, providerId: job.assignedProviderId, jobId, rating, comment,
    });
    await notify([job.assignedProviderId], {
      type: NOTIFICATION_TYPE.REVIEW_RECEIVED, title: 'New review', message: `You received a ${rating}-star review.`, link: '/provider/reviews',
    });
    return review;
  } catch (err) {
    if (err.code === 11000) throw ApiError.conflict('You have already reviewed this job. You can edit your review.');
    throw err;
  }
}

async function reviewShop(user, { shopId, rating, comment }) {
  if (user.role === ROLES.ADMIN) throw ApiError.forbidden();
  const shop = await findPublicShop(shopId);
  if (String(shop.ownerId) === String(user.id)) throw ApiError.forbidden('You cannot review your own shop.');
  if (await Review.exists({ reviewerId: user.id, shopId })) {
    throw ApiError.conflict('You have already reviewed this shop. You can edit your review.');
  }
  const review = await Review.create({ reviewerId: user.id, targetType: REVIEW_TARGET.SHOP, shopId, rating, comment });
  await notify([shop.ownerId], {
    type: NOTIFICATION_TYPE.REVIEW_RECEIVED, title: 'New review', message: `Your shop received a ${rating}-star review.`, link: '/shop/reviews',
  });
  return review;
}

export async function createReview(user, data) {
  if (containsAbusiveWord(data.comment)) throw abusive('comment');
  const review = data.targetType === REVIEW_TARGET.PROVIDER ? await reviewProvider(user, data) : await reviewShop(user, data);
  await refreshRating(review);
  return reviewView(review, await User.findById(user.id).select('name').lean());
}

// ---- PATCH /api/reviews/:id: the reviewer edits the stars or comment ----

export async function updateReview(user, reviewId, { rating, comment }) {
  const review = await Review.findOne({ _id: reviewId, reviewerId: user.id });
  if (!review) throw ApiError.notFound('Review not found.');
  if (containsAbusiveWord(comment)) throw abusive('comment');
  if (review.targetType === REVIEW_TARGET.PROVIDER) {
    await assertInsideWindow(await JobRequest.findById(review.jobId).select('confirmedAt').lean());
  }
  if (rating !== undefined) review.rating = rating;
  if (comment !== undefined) review.comment = comment;
  await review.save();
  await refreshRating(review);
  return reviewView(review, await User.findById(user.id).select('name').lean());
}

// ---- POST /api/reviews/:id/reply: once, by the reviewed provider or shop owner ----

async function isReviewedParty(review, userId) {
  if (review.targetType === REVIEW_TARGET.PROVIDER) return String(review.providerId) === String(userId);
  return Boolean(await Shop.exists({ _id: review.shopId, ownerId: userId }));
}

export async function replyToReview(user, reviewId, text) {
  const review = await Review.findOne({ _id: reviewId, status: REVIEW_STATUS.VISIBLE }).lean();
  if (!review || !(await isReviewedParty(review, user.id))) throw ApiError.notFound('Review not found.');
  if (containsAbusiveWord(text)) throw abusive('text');
  // Conditional update: only a review without a reply can be answered (FR-7.5).
  const updated = await Review.findOneAndUpdate(
    { _id: reviewId, 'reply.text': { $exists: false } },
    { $set: { reply: { text, at: new Date() } } },
    { new: true }
  ).lean();
  if (!updated) throw ApiError.conflict('You have already replied to this review.');
  await notify([review.reviewerId], {
    type: NOTIFICATION_TYPE.REVIEW_REPLIED, title: 'Reply to your review', message: 'Your review received a reply.',
    link: review.targetType === REVIEW_TARGET.SHOP ? `/shops/${review.shopId}` : null,
  });
  const reviewer = await User.findById(review.reviewerId).select('name').lean();
  return reviewView(updated, reviewer);
}

// ---- Lists ----

async function listFor(filter, page) {
  const [items, total] = await Promise.all([
    Review.find({ ...filter, status: REVIEW_STATUS.VISIBLE })
      .sort({ createdAt: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE)
      .populate('reviewerId', 'name').lean(),
    Review.countDocuments({ ...filter, status: REVIEW_STATUS.VISIBLE }),
  ]);
  return { reviews: items.map((r) => reviewView(r, r.reviewerId)), total, page, pageSize: PAGE_SIZE };
}

// GET /api/reviews?providerId=<profile id> or ?shopId=<shop id> (FR-7.3, public)
export async function listReviews({ providerId, shopId, page = 1 }) {
  if (shopId) {
    await findPublicShop(shopId);
    return listFor({ shopId }, page);
  }
  const profile = await ProviderProfile.findById(providerId).select('userId').lean();
  if (!profile) throw ApiError.notFound('Provider not found.');
  return listFor({ providerId: profile.userId }, page);
}

// GET /api/reviews/received: reviews of the logged-in provider or of the owner's shop,
// so they can reply (FR-7.5).
export async function listReceived(user, page = 1) {
  if (user.role === ROLES.PROVIDER) return listFor({ providerId: user.id }, page);
  const shop = await Shop.findOne({ ownerId: user.id }).select('_id').lean();
  if (!shop) return { reviews: [], total: 0, page, pageSize: PAGE_SIZE };
  return listFor({ shopId: shop._id }, page);
}

// GET /api/reviews/mine?jobId=… or ?shopId=…: the member's own review, so the page
// shows "Edit review" instead of "Write a review". Null when there is none.
export async function getMyReview(user, { jobId, shopId }) {
  const review = await Review.findOne({ reviewerId: user.id, ...(jobId ? { jobId } : { shopId }) }).lean();
  if (!review) return null;
  return reviewView(review, await User.findById(user.id).select('name').lean());
}
