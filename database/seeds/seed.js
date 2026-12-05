require('../../server/config/env');
const { connectDB, disconnectDB } = require('../../server/config/db');
const { seedDatabase } = require('./seedData');

async function runSeed() {
  try {
    await connectDB();
    await seedDatabase({ clearExisting: false });
    console.log('[Seed] Done.');
    await disconnectDB();
    process.exit(0);
  } catch (err) {
    console.error('[Seed] Failed:', err);
    await disconnectDB();
    process.exit(1);
  }
}

runSeed();
