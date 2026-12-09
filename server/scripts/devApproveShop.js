// DEVELOPMENT ONLY (D-61): approves or rejects a test shop so shop pages, reviews and
// search can be tried before the admin approval queue exists (Increment 6). It refuses
// to run when NODE_ENV is "production" and is not part of the app.
//
//   npm run dev:approve-shop -- owner@example.com
//   npm run dev:approve-shop -- owner@example.com reject "The address is missing"
import { withDatabase } from './lib/withDatabase.js';
import { User, Shop } from '../src/models/index.js';
import { ROLES, SHOP_STATUS } from '../src/constants/enums.js';

if (process.env.NODE_ENV === 'production') {
  console.error('dev:approve-shop is for development only. In production the administrator approves shops.');
  process.exit(1);
}

const [rawEmail, action = 'approve', note = ''] = process.argv.slice(2);
const email = rawEmail?.trim().toLowerCase();
if (!email || !['approve', 'reject'].includes(action)) {
  console.error('Usage: npm run dev:approve-shop -- owner@example.com [approve | reject "note"]');
  process.exit(1);
}

await withDatabase(async () => {
  const owner = await User.findOne({ email, role: ROLES.SHOP_OWNER }).select('_id').lean();
  if (!owner) throw new Error(`No shop owner account with the email ${email}`);
  const update = action === 'approve'
    ? { $set: { status: SHOP_STATUS.APPROVED }, $unset: { reviewNote: 1 } }
    : { $set: { status: SHOP_STATUS.REJECTED, reviewNote: note || 'Please check the shop details.' } };
  const result = await Shop.updateOne({ ownerId: owner._id }, update);
  if (result.matchedCount === 0) throw new Error('This shop owner has not created a shop yet.');
  console.log(`The shop of ${email} is now ${action === 'approve' ? 'Approved' : 'Rejected'} (development only).`);
});
