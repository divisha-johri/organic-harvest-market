const mongoose = require('mongoose');
const env = require('./env');

let memoryServer = null;

/**
 * Connects Mongoose to either the configured MongoDB URI or an in-memory
 * MongoDB instance when USE_IN_MEMORY_DB=true or NODE_ENV=test.
 */
async function connectDB() {
  let uri = env.mongoUri;

  if (env.useInMemoryDb || env.nodeEnv === 'test') {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri('greenroots');
    console.log('[DB] Using in-memory MongoDB instance');
  }

  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(uri);
  console.log(`[DB] Connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
}

/**
 * Cleanly closes the Mongoose connection and stops any in-memory server.
 */
async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
