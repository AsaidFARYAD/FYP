// DEVELOPMENT ONLY (D-38): marks a test provider as Verified so offers (BR-1) can be
// tried before the admin verification queue exists (Increment 6). It refuses to run
// when NODE_ENV is "production" and is not part of the app.
//
//   npm run dev:verify-provider -- provider@example.com
import { withDatabase } from './lib/withDatabase.js';
import { User, ProviderProfile } from '../src/models/index.js';
import { ROLES, VERIFICATION_STATUS } from '../src/constants/enums.js';

if (process.env.NODE_ENV === 'production') {
  console.error('dev:verify-provider is for development only. In production the administrator verifies providers.');
  process.exit(1);
}

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error('Usage: npm run dev:verify-provider -- provider@example.com');
  process.exit(1);
}

await withDatabase(async () => {
  const user = await User.findOne({ email, role: ROLES.PROVIDER }).select('_id').lean();
  if (!user) throw new Error(`No provider account with the email ${email}`);
  const result = await ProviderProfile.updateOne(
    { userId: user._id },
    { $set: { 'verification.status': VERIFICATION_STATUS.VERIFIED, 'verification.reviewedAt': new Date() } }
  );
  if (result.matchedCount === 0) throw new Error('This provider has not saved a profile yet (My profile).');
  console.log(`${email} is now Verified (development only).`);
});
