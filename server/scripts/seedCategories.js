// Inserts the 15 SDD service categories. Existing categories (matched by name) are
// left untouched, so admin edits are never overwritten.
//
//   npm run seed:categories
import { withDatabase } from './lib/withDatabase.js';
import { Category } from '../src/models/index.js';
import { CATEGORY_TYPE } from '../src/constants/enums.js';
import { SERVICE_CATEGORIES } from '../src/database/seeds/serviceCategories.js';

await withDatabase(async () => {
  const result = await Category.bulkWrite(
    SERVICE_CATEGORIES.map((c) => ({
      updateOne: {
        filter: { name: c.name },
        update: { $setOnInsert: { ...c, type: CATEGORY_TYPE.SERVICE, isActive: true } },
        upsert: true,
      },
    }))
  );
  console.log(
    `Categories: ${result.upsertedCount} added, ` +
      `${SERVICE_CATEGORIES.length - result.upsertedCount} already existed.`
  );
});
