// Inserts the 15 SDD service categories and the 8 shop categories of D-60. Existing
// categories (matched by name) are left untouched, so admin edits are never overwritten.
//
//   npm run seed:categories
import { withDatabase } from './lib/withDatabase.js';
import { Category } from '../src/models/index.js';
import { CATEGORY_TYPE } from '../src/constants/enums.js';
import { SERVICE_CATEGORIES } from '../src/database/seeds/serviceCategories.js';
import { SHOP_CATEGORIES } from '../src/database/seeds/shopCategories.js';

const ALL = [
  ...SERVICE_CATEGORIES.map((c) => ({ ...c, type: CATEGORY_TYPE.SERVICE })),
  ...SHOP_CATEGORIES.map((c) => ({ ...c, type: CATEGORY_TYPE.SHOP })),
];

await withDatabase(async () => {
  const result = await Category.bulkWrite(
    ALL.map((c) => ({
      updateOne: {
        filter: { name: c.name },
        update: { $setOnInsert: { ...c, isActive: true } },
        upsert: true,
      },
    }))
  );
  console.log(`Categories: ${result.upsertedCount} added, ${ALL.length - result.upsertedCount} already existed.`);
});
