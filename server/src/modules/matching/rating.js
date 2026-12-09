// The Bayesian average rating of BR-3, shared by search (FR-2.4) and the
// recommendation fallback (FR-6.7):  Rp = (C*m + r) / (C + n)
//   n = the provider's number of reviews, r = the sum of their ratings,
//   m = the platform mean rating, C = a small prior count (3, D-32).
import { ProviderProfile } from '../../models/index.js';

export const BAYES_PRIOR_COUNT = 3;

// m: the mean rating of providers that have reviews.
export async function platformMeanRating() {
  const [row] = await ProviderProfile.aggregate([
    { $match: { ratingCount: { $gt: 0 } } },
    { $group: { _id: null, mean: { $avg: '$ratingAvg' } } },
  ]);
  return row?.mean ?? 0;
}

export function bayesianRating(ratingAvg, ratingCount, mean) {
  return (BAYES_PRIOR_COUNT * mean + ratingAvg * ratingCount) / (BAYES_PRIOR_COUNT + ratingCount);
}
