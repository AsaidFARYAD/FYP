// Entry point: check configuration, connect to MongoDB, then start listening.
import { createApp } from './app.js';
import { env, assertRequiredEnv } from './config/env.js';
import { connectDatabase } from './database/connect.js';

async function start() {
  assertRequiredEnv();
  await connectDatabase(env.mongodbUri);
  console.log('MongoDB connected');
  if (!env.smtp.host) {
    console.log('SMTP_HOST is empty: emails will be printed here instead of being sent.');
  }

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`API listening on http://localhost:${env.port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start the API:', err.message);
  process.exit(1);
});
