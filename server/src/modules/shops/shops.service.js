// Shop pages, catalogue and promotions (FR-5.1 to FR-5.5, BR-9, Figure 4.6, Figure 4.17).
//   - one shop per owner (D-66), checked here;
//   - a new shop is Pending and goes public after approval (BR-9, D-61);
//   - a Rejected shop that is edited goes back to Pending (resubmitted, Fig. 4.6);
//   - edits to an Approved shop and its catalogue are public at once (BR-9);
//   - promotions are shown until their end date (FR-5.3);
//   - open/closed comes from the timings (FR-5.4, D-62).
import { Shop, CatalogueItem, Category, User } from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { toGeoPoint, fromGeoPoint } from '../../utils/geo.js';
import { saveImage, deleteImage, publicUrl } from '../../utils/fileStorage.js';
import { MAX_SHOP_PHOTOS } from '../../constants/uploads.js';
import { ACCOUNT_STATUS, CATEGORY_TYPE, SHOP_STATUS } from '../../constants/enums.js';
import { isOpenNow } from './shopHours.js';

const activePromotions = (shop, now = new Date()) =>
  (shop.promotions ?? []).filter((p) => p.endDate > now);

const promotionView = (p) => ({ id: String(p._id), title: p.title, endDate: p.endDate });

export function itemView(item) {
  return {
    id: String(item._id),
    name: item.name,
    type: item.type,
    price: item.price ?? null,
    picture: publicUrl(item.picture),
    isAvailable: item.isAvailable,
  };
}

// The public shop page. Status and the admin's note are added only for the owner.
function toShopView(shop, items) {
  return {
    id: String(shop._id),
    name: shop.name,
    category: shop.categoryId?.name
      ? { id: String(shop.categoryId._id), name: shop.categoryId.name, nameUrdu: shop.categoryId.nameUrdu }
      : null,
    description: shop.description ?? '',
    address: shop.address ?? '',
    location: fromGeoPoint(shop.location),
    timings: (shop.timings ?? []).map(({ day, open, close }) => ({ day, open, close })),
    isOpenNow: isOpenNow(shop.timings),
    phone: shop.phone ?? null,
    whatsapp: shop.whatsapp ?? null,
    logo: publicUrl(shop.logo),
    photos: (shop.photos ?? []).map(publicUrl),
    promotions: activePromotions(shop).map(promotionView),
    ratingAvg: shop.ratingAvg,
    ratingCount: shop.ratingCount,
    items: items.map(itemView),
  };
}

const loadItems = (shopId) => CatalogueItem.find({ shopId }).sort({ name: 1 }).lean();

async function assertShopCategory(categoryId) {
  const ok = await Category.exists({ _id: categoryId, isActive: true, type: CATEGORY_TYPE.SHOP });
  if (!ok) throw ApiError.badRequest('Choose a shop category.', { categoryId: 'Unknown shop category.' });
}

// The editable fields of FR-5.1. A field left out of the form is cleared.
async function shopFields(data) {
  await assertShopCategory(data.categoryId);
  const set = { name: data.name, categoryId: data.categoryId, timings: data.timings ?? [] };
  const unset = {};
  for (const field of ['description', 'address', 'phone', 'whatsapp']) {
    if (data[field] === undefined || data[field] === '') unset[field] = 1;
    else set[field] = data[field];
  }
  if (data.location) set.location = toGeoPoint(data.location);
  else unset.location = 1;
  return { set, unset };
}

// ---- The owner's own shop ----

async function findOwnShop(ownerId) {
  const shop = await Shop.findOne({ ownerId });
  if (!shop) throw ApiError.conflict('Create your shop first.', { shop: 'Create your shop first.' });
  return shop;
}

// GET /api/shops/mine. Null before the shop is created. The owner also sees the
// status, the admin's note and expired promotions.
export async function getOwnShop(ownerId) {
  const shop = await Shop.findOne({ ownerId }).populate('categoryId', 'name nameUrdu').lean();
  if (!shop) return null;
  return {
    ...toShopView(shop, await loadItems(shop._id)),
    status: shop.status,
    reviewNote: shop.reviewNote ?? '',
    allPromotions: (shop.promotions ?? []).map((p) => ({ ...promotionView(p), expired: p.endDate <= new Date() })),
  };
}

// POST /api/shops: the new shop waits for approval (BR-9).
export async function createShop(ownerId, data) {
  if (await Shop.exists({ ownerId })) throw ApiError.conflict('You already have a shop. Edit it from My shop.');
  const { set } = await shopFields(data);
  await Shop.create({ ...set, ownerId, status: SHOP_STATUS.PENDING });
  return getOwnShop(ownerId);
}

// PUT /api/shops/mine
export async function updateShop(ownerId, data) {
  const shop = await findOwnShop(ownerId);
  const { set, unset } = await shopFields(data);
  if (shop.status === SHOP_STATUS.REJECTED) {
    set.status = SHOP_STATUS.PENDING; // corrected and sent again (Figure 4.6)
    unset.reviewNote = 1;
  }
  await Shop.updateOne(
    { _id: shop._id },
    { $set: set, ...(Object.keys(unset).length && { $unset: unset }) },
    { runValidators: true }
  );
  return getOwnShop(ownerId);
}

// POST /api/shops/mine/logo
export async function setLogo(ownerId, file) {
  const shop = await findOwnShop(ownerId);
  const old = shop.logo;
  shop.logo = await saveImage(file, { folder: 'shops' });
  await shop.save();
  await deleteImage(old);
  return getOwnShop(ownerId);
}

// POST /api/shops/mine/photos: at most 6 in total (D-66).
export async function addPhotos(ownerId, files) {
  const shop = await findOwnShop(ownerId);
  if (shop.photos.length + files.length > MAX_SHOP_PHOTOS) {
    throw ApiError.badRequest(`You can have at most ${MAX_SHOP_PHOTOS} shop photos.`, { photos: `At most ${MAX_SHOP_PHOTOS} photos.` });
  }
  for (const file of files) shop.photos.push(await saveImage(file, { folder: 'shops' }));
  await shop.save();
  return getOwnShop(ownerId);
}

// DELETE /api/shops/mine/photos/:fileName
export async function removePhoto(ownerId, fileName) {
  const shop = await findOwnShop(ownerId);
  const stored = shop.photos.find((p) => p === `shops/${fileName}`);
  if (!stored) throw ApiError.notFound('Photo not found.');
  shop.photos.pull(stored);
  await shop.save();
  await deleteImage(stored);
  return getOwnShop(ownerId);
}

// POST /api/shops/mine/promotions (FR-5.3)
export async function addPromotion(ownerId, { title, endDate }) {
  const shop = await findOwnShop(ownerId);
  shop.promotions.push({ title, endDate });
  await shop.save();
  return getOwnShop(ownerId);
}

// DELETE /api/shops/mine/promotions/:promotionId
export async function removePromotion(ownerId, promotionId) {
  const result = await Shop.updateOne({ ownerId, 'promotions._id': promotionId }, { $pull: { promotions: { _id: promotionId } } });
  if (result.matchedCount === 0) throw ApiError.notFound('Offer not found.');
  return getOwnShop(ownerId);
}

// ---- Catalogue items (FR-5.2): /api/shops/:id/items ----

async function findShopOf(ownerId, shopId) {
  const shop = await Shop.findOne({ _id: shopId, ownerId }).select('_id').lean();
  if (!shop) throw ApiError.notFound('Shop not found.');
  return shop;
}

export async function addItem(ownerId, shopId, data, picture) {
  await findShopOf(ownerId, shopId);
  const item = await CatalogueItem.create({
    shopId,
    name: data.name,
    type: data.type,
    ...(data.price != null && { price: data.price }),
    ...(data.isAvailable != null && { isAvailable: data.isAvailable }),
    ...(picture && { picture: await saveImage(picture, { folder: 'items' }) }),
  });
  return itemView(item);
}

// Only the fields sent are changed; a new picture replaces the old one.
export async function updateItem(ownerId, shopId, itemId, data, picture) {
  await findShopOf(ownerId, shopId);
  const item = await CatalogueItem.findOne({ _id: itemId, shopId });
  if (!item) throw ApiError.notFound('Item not found.');
  for (const field of ['name', 'type', 'price', 'isAvailable']) {
    if (data[field] !== undefined) item[field] = data[field];
  }
  const old = item.picture;
  if (picture) item.picture = await saveImage(picture, { folder: 'items' });
  await item.save();
  if (picture) await deleteImage(old);
  return itemView(item);
}

export async function removeItem(ownerId, shopId, itemId) {
  await findShopOf(ownerId, shopId);
  const item = await CatalogueItem.findOneAndDelete({ _id: itemId, shopId }).lean();
  if (!item) throw ApiError.notFound('Item not found.');
  await deleteImage(item.picture);
}

// ---- Public pages ----

// A shop is public only when it is Approved and its owner's account is active.
export async function findPublicShop(shopId) {
  const shop = await Shop.findOne({ _id: shopId, status: SHOP_STATUS.APPROVED }).populate('categoryId', 'name nameUrdu').lean();
  if (!shop) throw ApiError.notFound('Shop not found.');
  const owner = await User.findById(shop.ownerId).select('status').lean();
  if (owner?.status !== ACCOUNT_STATUS.ACTIVE) throw ApiError.notFound('Shop not found.');
  return shop;
}

// GET /api/shops/:id
export async function getPublicShop(shopId) {
  const shop = await findPublicShop(shopId);
  return toShopView(shop, await loadItems(shop._id));
}

// GET /api/shops/:id/items
export async function listPublicItems(shopId) {
  const shop = await findPublicShop(shopId);
  return (await loadItems(shop._id)).map(itemView);
}

// The card shown in shop search results and on the map.
export function toShopCard(shop) {
  return {
    id: String(shop._id),
    name: shop.name,
    category: shop.category ? { id: String(shop.category._id), name: shop.category.name, nameUrdu: shop.category.nameUrdu } : null,
    address: shop.address ?? '',
    location: fromGeoPoint(shop.location),
    distanceKm: shop.distanceM != null ? Math.round(shop.distanceM / 100) / 10 : null,
    logo: publicUrl(shop.logo),
    isOpenNow: isOpenNow(shop.timings),
    hasPromotion: activePromotions(shop).length > 0,
    ratingAvg: shop.ratingAvg,
    ratingCount: shop.ratingCount,
    phone: shop.phone ?? null,
    whatsapp: shop.whatsapp ?? null,
  };
}
