// Provider search (FR-2.1 to FR-2.4, BR-3, BR-8, D-29, D-30).
//
// Who is shown (FR-2.3): providers whose account is active and who have chosen a
// service location. When the searcher gives a point, only providers whose own service
// radius reaches that point, and who are inside the search radius, are shown (BR-8).
// Without a point, a typed area name is matched against the provider's area (D-34).
//
// Keywords (FR-2.1) match a provider's skills, bio, or the names and keywords of the
// services they offer. When no service is chosen, the AI service also maps the text
// to a category (FR-2.2, D-56), so "bijli ka kaam" finds electricians.
import mongoose from 'mongoose';
import { ProviderProfile, Category, Setting, User } from '../../models/index.js';
import { COLLECTIONS } from '../../constants/collections.js';
import { ACCOUNT_STATUS, CATEGORY_TYPE, ROLES, VERIFICATION_STATUS } from '../../constants/enums.js';
import { escapeRegex, fromGeoPoint, toGeoPoint } from '../../utils/geo.js';
import { publicUrl } from '../../utils/fileStorage.js';
import { BAYES_PRIOR_COUNT, platformMeanRating } from '../matching/rating.js';
import { confidentCategoryId } from '../matching/matching.service.js';

export const PAGE_SIZE = 20;

// Builds the MongoDB filter from the keyword and the FR-2.4 filters.
async function buildFilter({ q, categoryId, minRating, verified, availability, maxPrice }) {
  // A provider with no listed service yet (only a waiting service request, D-82) is not shown.
  const filter = { 'categoryIds.0': { $exists: true } };
  if (categoryId) filter.categoryIds = new mongoose.Types.ObjectId(categoryId); // aggregation does not convert ids itself
  if (q) {
    const pattern = new RegExp(escapeRegex(q), 'i');
    const matchingCategories = await Category.find({
      isActive: true,
      type: CATEGORY_TYPE.SERVICE,
      $or: [{ name: pattern }, { nameUrdu: pattern }, { keywords: pattern }],
    }).distinct('_id');
    if (!categoryId) {
      const predicted = await confidentCategoryId(q);
      if (predicted) matchingCategories.push(new mongoose.Types.ObjectId(predicted));
    }
    filter.$or = [{ skills: pattern }, { bio: pattern }, { categoryIds: { $in: matchingCategories } }];
  }
  if (minRating !== undefined) filter.ratingAvg = { $gte: minRating };
  if (verified) filter['verification.status'] = VERIFICATION_STATUS.VERIFIED;
  if (availability) filter.availability = availability;
  if (maxPrice !== undefined) filter.visitCharge = { $lte: maxPrice };
  return filter;
}

export async function searchProviders(params) {
  const { lat, lng, sort = 'best', page = 1 } = params;
  const hasPoint = lat !== undefined && lng !== undefined;
  const filter = await buildFilter(params);
  // FR-2.3: only active accounts. The few provider accounts that are not active are
  // read first and left out in the profile query itself, so the account join below is
  // done only for the cards on one page (D-77, found by the PER-4 check).
  const inactive = await User.find({ role: ROLES.PROVIDER, status: { $ne: ACCOUNT_STATUS.ACTIVE } }).distinct('_id');
  filter.userId = { $nin: inactive };
  // Without a map point, a typed area name matches the provider's area (D-34).
  if (!hasPoint && params.area) {
    const inArea = await User.find({ role: ROLES.PROVIDER, area: new RegExp(escapeRegex(params.area), 'i') }).distinct('_id');
    filter.userId.$in = inArea;
  }
  const settings = await Setting.findOne().select('defaultRadiusKm').lean();
  const radiusKm = params.radiusKm ?? settings?.defaultRadiusKm ?? 10;
  const mean = await platformMeanRating();

  const pipeline = [];

  // 1. Location. $geoNear must be the first stage; it only returns profiles that
  //    have a serviceLocation and adds the distance in metres.
  if (hasPoint) {
    pipeline.push(
      {
        $geoNear: {
          near: toGeoPoint({ lat, lng }),
          key: 'serviceLocation',
          distanceField: 'distanceM',
          maxDistance: radiusKm * 1000,
          query: filter,
          spherical: true,
        },
      },
      // BR-8: the provider's own service radius must reach the searcher.
      { $match: { $expr: { $lte: ['$distanceM', { $multiply: ['$serviceRadiusKm', 1000] }] } } }
    );
  } else {
    pipeline.push({ $match: { ...filter, serviceLocation: { $exists: true } } });
  }

  // 2. Sort (FR-2.4). "Best match" uses the Bayesian rating, then distance, the same
  //    order the SDD uses when the AI ranker is not available (FR-6.7).
  pipeline.push({
    $addFields: {
      bayesRating: {
        $divide: [
          { $add: [BAYES_PRIOR_COUNT * mean, { $multiply: ['$ratingAvg', '$ratingCount'] }] },
          { $add: [BAYES_PRIOR_COUNT, '$ratingCount'] },
        ],
      },
    },
  });
  const sortStage = {
    best: { bayesRating: -1, ...(hasPoint && { distanceM: 1 }), _id: 1 },
    rating: { ratingAvg: -1, ratingCount: -1, _id: 1 },
    distance: { distanceM: 1, _id: 1 },
  }[sort];
  pipeline.push({ $sort: sortStage });

  // 3. One page of results plus the total count. The account (name, area) and the
  //    category names are looked up only for the cards on this page (D-77).
  pipeline.push({
    $facet: {
      results: [
        { $skip: (page - 1) * PAGE_SIZE },
        { $limit: PAGE_SIZE },
        { $lookup: { from: COLLECTIONS.USERS, localField: 'userId', foreignField: '_id', as: 'user' } },
        { $unwind: '$user' },
        { $lookup: { from: COLLECTIONS.CATEGORIES, localField: 'categoryIds', foreignField: '_id', as: 'categories' } },
      ],
      total: [{ $count: 'count' }],
    },
  });

  const [{ results, total }] = await ProviderProfile.aggregate(pipeline);
  return {
    providers: results.map(toSearchCard),
    total: total[0]?.count ?? 0,
    page,
    pageSize: PAGE_SIZE,
    radiusKm: hasPoint ? radiusKm : null,
  };
}

// One result card. Fields are listed one by one, because an aggregation ignores the
// model's select:false, so CNIC paths and account details must never be copied whole.
function toSearchCard(p) {
  return {
    id: String(p._id),
    name: p.user.name,
    area: p.user.area,
    categories: p.categories.map((c) => ({ id: String(c._id), name: c.name, nameUrdu: c.nameUrdu })),
    skills: p.skills ?? [],
    experienceYears: p.experienceYears ?? null,
    visitCharge: p.visitCharge ?? null,
    availability: p.availability,
    verified: p.verification?.status === VERIFICATION_STATUS.VERIFIED,
    ratingAvg: p.ratingAvg,
    ratingCount: p.ratingCount,
    profilePhoto: publicUrl(p.profilePhoto),
    serviceLocation: fromGeoPoint(p.serviceLocation),
    distanceKm: p.distanceM === undefined ? null : Math.round(p.distanceM / 100) / 10,
  };
}
