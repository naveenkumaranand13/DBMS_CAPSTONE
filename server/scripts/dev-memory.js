/**
 * Development-only launcher.
 * Starts an in-memory MongoDB, seeds it, then boots the real API.
 * Handy when MongoDB is not installed locally. Data disappears on exit.
 *
 * Run: npm run dev:memory
 * Use a real MONGODB_URI + `npm run seed` for persistent data.
 */
require('dotenv').config();

const { MongoMemoryServer } = require('mongodb-memory-server');

async function main() {
  const mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri('hostel_hub_dev');
  process.env.JWT_SECRET =
    process.env.JWT_SECRET || 'dev-only-secret-change-me-before-production';
  process.env.NODE_ENV = 'development';

  const { connectDB } = require('../src/config/db');
  await connectDB();

  console.log('[dev:memory] seeding demo data...');
  const { seedDatabase } = require('../src/seed/seed');
  await seedDatabase();

  const app = require('../src/app');
  const port = Number(process.env.PORT) || 5000;

  const server = app.listen(port, () => {
    console.log(`\n[dev:memory] API ready on http://localhost:${port}`);
    console.log('[dev:memory] Data is in memory and resets when you stop this process.\n');
  });

  const shutdown = async () => {
    console.log('\n[dev:memory] shutting down...');
    await new Promise((resolve) => server.close(resolve));
    const mongoose = require('mongoose');
    await mongoose.disconnect();
    await mongo.stop();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((error) => {
  console.error('[dev:memory] failed:', error);
  process.exit(1);
});
