// Shop search for the search page and the map (FR-2.1, FR-5.1, BR-9, D-63).
//
// Who is shown: Approved shops whose owner's account is active. With a map point,
// only shops with a location inside the search radius, nearest first. Without a
// point, shops are sorted by rating.
//
// Keywords (D-63) match the shop's name or description, its category name, or the
// name of any of its catalogue items. The AI is not used: its dataset covers service
// categories only.
import mongoose from 'mongoose';
import { Shop, Category, CatalogueItem, Setting } from '../../models/index.js';
import { COLLECTIONS } from '../../constants/collections.js';
import { ACCOUNT_STATUS, CATEGORY_TYPE, SHOP_STATUS } from '../../constants/enums.js';
import { escapeRegex, toGeoPoint } from '../../utils/geo.js';
import { toShopCard } from '../shops/shops.service.js';
import { PAGE_SIZE } from './search.service.js';

async function buildFilter({ q, categoryId }) {
  const filter = { status: SHOP_STATUS.APPROVED };
  if (categoryId) filter.categoryId = new mongoose.Types.ObjectId(categoryId);
  if (q) {
    const pattern = new RegExp(escapeRegex(q), 'i');
    const [categoryIds, shopIdsWithItem] = await Promise.all([
      Category.find({ type: CATEGORY_TYPE.SHOP, $or: [{ name: pattern }, { nameUrdu: pattern }] }).distinct('_id'),
      CatalogueItem.find({ name: pattern }).distinct('shopId'),
    ]);
    filter.$or = [
      { name: pattern },
      { description: pattern },
      { categoryId: { $in: categoryIds } },
      { _id: { $in: shopIdsWithItem } },
    ];
  }
  return filter;
}

export async function searchShops(params) {
  const { lat, lng, page = 1 } = params;
  const hasPoint = lat !== undefined && lng !== undefined;
  const filter = await buildFilter(params);
  const settings = await Setting.findOne().select('defaultRadiusKm').lean();
  const radiusKm = params.radiusKm ?? settings?.defaultRadiusKm ?? 10; // BR-8 default

  const pipeline = hasPoint
    ? [{
      $geoNear: {
        near: toGeoPoint({ lat, lng }), key: 'location', distanceField: 'distanceM',
        maxDistance: radiusKm * 1000, query: filter, spherical: true,
      },
    }]
    : [{ $match: filter }, { $sort: { ratingAvg: -1, ratingCount: -1, name: 1 } }];

  pipeline.push(
    { $lookup: { from: COLLECTIONS.USERS, localField: 'ownerId', foreignField: '_id', as: 'owner' } },
    { $match: { 'owner.status': ACCOUNT_STATUS.ACTIVE } },
    { $lookup: { from: COLLECTIONS.CATEGORIES, localField: 'categoryId', foreignField: '_id', as: 'category' } },
    { $set: { category: { $first: '$category' } } },
    {
      $facet: {
        results: [{ $skip: (page - 1) * PAGE_SIZE }, { $limit: PAGE_SIZE }],
        total: [{ $count: 'count' }],
      },
    }
  );

  const [{ results, total }] = await Shop.aggregate(pipeline);
  return {
    shops: results.map(toShopCard),
    total: total[0]?.count ?? 0,
    page,
    pageSize: PAGE_SIZE,
    radiusKm: hasPoint ? radiusKm : null,
  };
}
