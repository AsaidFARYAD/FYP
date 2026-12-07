// Creates the single settings document with the SDD default values, if it does not
// exist yet. Running it again changes nothing.
//
//   npm run seed:settings
import { withDatabase } from './lib/withDatabase.js';
import { Setting } from '../src/models/index.js';

await withDatabase(async () => {
  if (await Setting.exists({})) {
    console.log('Settings document already exists. Nothing was changed.');
    return;
  }
  await Setting.create({});
  console.log('Settings document created with SDD defaults.');
});
