// DEVELOPMENT ONLY (D-49): prepares the accounts the Increment 3 Postman collection
// needs, because Postman cannot click an email link or act as the administrator:
//   - a customer with a verified email (FR-1.3: posting jobs needs one)
//   - two verified providers with a profile in Vehari (BR-1: only verified providers send offers)
//   - a shop owner, for Increment 5 (the shop itself is created by the collection, D-61)
//   - Increment 6: an unverified provider C (for the verification queue) and an
//     administrator. Like the seed script (SEC-8), this is the only other way an admin
//     account is made, and only in development.
// The accounts use fixed test emails (postman3.*@example.com). Running the script again
// first removes the old ones with their jobs, offers, notifications and job photos.
// It refuses to run when NODE_ENV is "production".
//
//   npm run dev:postman-accounts            create (or re-create) the accounts
//   npm run dev:postman-accounts -- remove  only remove them
import bcrypt from 'bcrypt';
import { withDatabase } from './lib/withDatabase.js';
import {
  User, ProviderProfile, Category, JobRequest, Offer, Notification, TrainingSample,
  Shop, CatalogueItem, Review, Report, Message, AdminLog,
} from '../src/models/index.js';
import { deleteImage } from '../src/utils/fileStorage.js';
import { CATEGORY_TYPE, ROLES, SAMPLE_SOURCE, VERIFICATION_STATUS } from '../src/constants/enums.js';

if (process.env.NODE_ENV === 'production') {
  console.error('dev:postman-accounts is for development only.');
  process.exit(1);
}

const PASSWORD = 'Postman123'; // the same as the collection's {{password}} variable
const ACCOUNTS = [
  { key: 'customer', name: 'Postman Customer', email: 'postman3.customer@example.com', phone: '03990000301', role: ROLES.USER },
  { key: 'providerA', name: 'Postman Provider A', email: 'postman3.provider.a@example.com', phone: '03990000302', role: ROLES.PROVIDER, lat: 30.045 },
  { key: 'providerB', name: 'Postman Provider B', email: 'postman3.provider.b@example.com', phone: '03990000303', role: ROLES.PROVIDER, lat: 30.072 },
  { key: 'shopOwner', name: 'Postman Shop Owner', email: 'postman3.shop@example.com', phone: '03990000304', role: ROLES.SHOP_OWNER },
  { key: 'providerC', name: 'Postman Provider C', email: 'postman3.provider.c@example.com', phone: '03990000306', role: ROLES.PROVIDER, lat: 30.05, unverified: true },
  { key: 'admin', name: 'Postman Admin', email: 'postman3.admin@example.com', phone: '03990000305', role: ROLES.ADMIN },
];
const VEHARI_LNG = 72.35;

async function removeAccounts() {
  const users = await User.find({ email: { $in: ACCOUNTS.map((a) => a.email) } }).select('_id').lean();
  const ids = users.map((u) => u._id);
  const jobs = await JobRequest.find({ customerId: { $in: ids } }).select('photos').lean();
  // Increment 6: provider C's CNIC images (private) and the Postman admin's log entries.
  const cnic = await ProviderProfile.find({ userId: { $in: ids } }).select('+verification.cnicFront +verification.cnicBack').lean();
  for (const p of cnic) for (const f of [p.verification?.cnicFront, p.verification?.cnicBack]) await deleteImage(f, { isPrivate: true });
  await AdminLog.deleteMany({ adminId: { $in: ids } });
  for (const job of jobs) for (const photo of job.photos ?? []) await deleteImage(photo);
  await Offer.deleteMany({ $or: [{ jobId: { $in: jobs.map((j) => j._id) } }, { providerId: { $in: ids } }] });
  await Message.deleteMany({ jobId: { $in: jobs.map((j) => j._id) } });
  await JobRequest.deleteMany({ _id: { $in: jobs.map((j) => j._id) } });
  // Increment 5: the shop with its images and items, and reviews and reports by or about the accounts.
  const shops = await Shop.find({ ownerId: { $in: ids } }).lean();
  const items = await CatalogueItem.find({ shopId: { $in: shops.map((s) => s._id) } }).lean();
  for (const path of [...shops.flatMap((s) => [s.logo, ...(s.photos ?? [])]), ...items.map((i) => i.picture)]) await deleteImage(path);
  await CatalogueItem.deleteMany({ shopId: { $in: shops.map((s) => s._id) } });
  await Review.deleteMany({ $or: [{ reviewerId: { $in: ids } }, { providerId: { $in: ids } }, { shopId: { $in: shops.map((s) => s._id) } }] });
  await Report.deleteMany({ $or: [{ reporterId: { $in: ids } }, { ownerId: { $in: ids } }] });
  await Shop.deleteMany({ _id: { $in: shops.map((s) => s._id) } });
  // Each posted job also became a training sample (FR-6.5). Samples do not point back
  // to their job, but every job the Postman collections post starts with "Postman test:".
  await TrainingSample.deleteMany({ source: SAMPLE_SOURCE.USER, text: /^Postman test:/ });
  await Notification.deleteMany({ userId: { $in: ids } });
  await ProviderProfile.deleteMany({ userId: { $in: ids } });
  await User.deleteMany({ _id: { $in: ids } });
  // The Increment 6 collection adds and merges two test categories (D-68).
  await Category.deleteMany({ name: /^Postman Test / });
  console.log(`Removed ${ids.length} Postman accounts, ${jobs.length} jobs, ${shops.length} shops and their offers, reviews and notifications.`);
}

await withDatabase(async () => {
  await removeAccounts();
  if (process.argv[2] === 'remove') return;

  const category = await Category.findOne({ isActive: true, type: CATEGORY_TYPE.SERVICE }).sort({ name: 1 }).lean();
  if (!category) throw new Error('No active service category. Run npm run seed:categories first.');
  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  for (const a of ACCOUNTS) {
    const user = await User.create({
      name: a.name, email: a.email, phone: a.phone, role: a.role, area: 'Block C, Vehari', passwordHash, emailVerified: true,
    });
    if (a.role === ROLES.PROVIDER) {
      await ProviderProfile.create({
        userId: user._id,
        categoryIds: [category._id],
        skills: ['postman test'],
        serviceLocation: { type: 'Point', coordinates: [VEHARI_LNG, a.lat] },
        serviceRadiusKm: 10,
        verification: a.unverified ? {} : { status: VERIFICATION_STATUS.VERIFIED, reviewedAt: new Date() },
      });
    }
  }
  console.log(`Created the Postman customer, two verified providers, an unverified provider, a shop owner and an admin (service: ${category.name}). Password: ${PASSWORD}`);
});
