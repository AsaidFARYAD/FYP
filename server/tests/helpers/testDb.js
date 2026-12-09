// Database tests run only when TEST_MONGODB_URI is set, and only against a database
// whose name contains "test", so they can never touch real data. Otherwise they are
// reported as skipped.
//
//   $env:TEST_MONGODB_URI = "mongodb+srv://.../community_hub_test?retryWrites=true"
//   npm test
import './setupEnv.js';
import mongoose from 'mongoose';
import {
  User, Category, AdminLog, ProviderProfile, JobRequest, Offer, Notification, TrainingSample,
  Shop, CatalogueItem, Review, Report, Message,
} from '../../src/models/index.js';

const uri = process.env.TEST_MONGODB_URI ?? '';
const dbName = (() => {
  try { return new URL(uri.replace(/^mongodb(\+srv)?:/, 'http:')).pathname.slice(1); } catch { return ''; }
})();

export const dbSkipReason = !uri
  ? 'TEST_MONGODB_URI is not set'
  : !dbName.toLowerCase().includes('test')
    ? `refusing to use database "${dbName}": its name must contain "test"`
    : false;

// Test data is recognisable by this email domain and name prefix, and is removed after.
export const TEST_EMAIL_DOMAIN = 'tests.communityhub.invalid';
export const TEST_CATEGORY_PREFIX = 'zz-test-';

let counter = 0;
export function uniqueUser(overrides = {}) {
  counter += 1;
  const n = `${Date.now()}`.slice(-6) + String(counter).padStart(3, '0');
  return {
    name: 'Test Member',
    email: `member${n}@${TEST_EMAIL_DOMAIN}`,
    phone: `03${n.padStart(9, '0').slice(-9)}`,
    password: 'secret123',
    area: 'Block C, Vehari',
    role: 'user',
    ...overrides,
  };
}

export async function connectTestDb() {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  await Promise.all([
    User.syncIndexes(), Category.syncIndexes(), ProviderProfile.syncIndexes(),
    JobRequest.syncIndexes(), Offer.syncIndexes(), Notification.syncIndexes(),
    Shop.syncIndexes(), CatalogueItem.syncIndexes(), Review.syncIndexes(), Message.syncIndexes(),
  ]);
}

export async function cleanupAndDisconnect() {
  const users = await User.find({ email: new RegExp(`@${TEST_EMAIL_DOMAIN.replace(/\./g, '\\.')}$`) }).select('_id');
  const ids = users.map((u) => u._id);
  await AdminLog.deleteMany({ adminId: { $in: ids } });
  const jobIds = await JobRequest.find({ customerId: { $in: ids } }).distinct('_id');
  await Offer.deleteMany({ $or: [{ jobId: { $in: jobIds } }, { providerId: { $in: ids } }] });
  await Message.deleteMany({ jobId: { $in: jobIds } });
  const shopIds = await Shop.find({ ownerId: { $in: ids } }).distinct('_id');
  await CatalogueItem.deleteMany({ shopId: { $in: shopIds } });
  await Review.deleteMany({ $or: [{ reviewerId: { $in: ids } }, { providerId: { $in: ids } }, { shopId: { $in: shopIds } }] });
  await Report.deleteMany({ $or: [{ reporterId: { $in: ids } }, { ownerId: { $in: ids } }] });
  await Shop.deleteMany({ _id: { $in: shopIds } });
  await JobRequest.deleteMany({ _id: { $in: jobIds } });
  await Notification.deleteMany({ userId: { $in: ids } });
  await ProviderProfile.deleteMany({ userId: { $in: ids } });
  await User.deleteMany({ _id: { $in: ids } });
  const testCategories = await Category.find({ name: new RegExp(`^${TEST_CATEGORY_PREFIX}`) }).distinct('_id');
  await TrainingSample.deleteMany({ categoryId: { $in: testCategories } });
  await Category.deleteMany({ _id: { $in: testCategories } });
  await mongoose.disconnect();
}
