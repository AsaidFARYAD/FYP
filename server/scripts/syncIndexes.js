// Creates the 15 collections and builds the indexes of SDD Table 4.9 (unique,
// 2dsphere, compound). Safe to run again: it only adds what is missing and removes
// indexes that are no longer in the models.
//
//   npm run db:sync
import { withDatabase } from './lib/withDatabase.js';
import * as models from '../src/models/index.js';

await withDatabase(async () => {
  for (const model of Object.values(models)) {
    await model.createCollection();
    await model.syncIndexes();
    const indexes = await model.listIndexes();
    console.log(`${model.collection.name.padEnd(18)} ${indexes.length} indexes`);
  }
  console.log(`Done: ${Object.keys(models).length} collections ready.`);
});
