// Runs a seed task with a database connection, then always disconnects.
// Scripts are started with `node --env-file=.env scripts/<name>.js` (see package.json).
import { env } from '../../src/config/env.js';
import { connectDatabase, disconnectDatabase } from '../../src/database/connect.js';

export async function withDatabase(task) {
  if (!env.mongodbUri) {
    console.error('MONGODB_URI is not set in server/.env');
    process.exit(1);
  }
  try {
    await connectDatabase(env.mongodbUri);
    await task();
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}
