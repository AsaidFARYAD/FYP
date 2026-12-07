// One-time creation of the first administrator (SDD 4.4.3, SEC-8).
// Reads the details from server/.env (ADMIN_*). This is the ONLY way an admin
// account is created (decision D-14). It refuses to run if an admin already exists.
//
//   npm run seed:admin
import bcrypt from 'bcrypt';
import { withDatabase } from './lib/withDatabase.js';
import { User } from '../src/models/index.js';
import { ROLES, ACCOUNT_STATUS, PHONE_REGEX, PASSWORD_REGEX } from '../src/constants/enums.js';

function readAdminEnv() {
  const admin = {
    name: process.env.ADMIN_NAME?.trim(),
    email: process.env.ADMIN_EMAIL?.trim().toLowerCase(),
    phone: process.env.ADMIN_PHONE?.trim(),
    area: process.env.ADMIN_AREA?.trim(),
    password: process.env.ADMIN_PASSWORD ?? '',
  };
  const missing = Object.entries(admin)
    .filter(([, value]) => !value)
    .map(([key]) => `ADMIN_${key.toUpperCase()}`);
  if (missing.length) throw new Error(`Missing in server/.env: ${missing.join(', ')}`);
  if (!PHONE_REGEX.test(admin.phone)) throw new Error('ADMIN_PHONE must be 03XXXXXXXXX');
  if (!PASSWORD_REGEX.test(admin.password)) {
    throw new Error('ADMIN_PASSWORD needs at least 8 characters with letters and digits');
  }
  return admin;
}

await withDatabase(async () => {
  const admin = readAdminEnv();

  const existingAdmin = await User.exists({ role: ROLES.ADMIN });
  if (existingAdmin) {
    console.log('An administrator already exists. Nothing was changed.');
    return;
  }

  const taken = await User.exists({ $or: [{ email: admin.email }, { phone: admin.phone }] });
  if (taken) throw new Error('ADMIN_EMAIL or ADMIN_PHONE is already used by another account');

  const rounds = Number(process.env.BCRYPT_SALT_ROUNDS) || 12;
  await User.create({
    name: admin.name,
    email: admin.email,
    phone: admin.phone,
    area: admin.area,
    passwordHash: await bcrypt.hash(admin.password, rounds),
    role: ROLES.ADMIN,
    emailVerified: true,
    status: ACCOUNT_STATUS.ACTIVE,
  });
  console.log(`Administrator created: ${admin.email}`);
  console.log('You can now remove ADMIN_PASSWORD from server/.env.');
});
