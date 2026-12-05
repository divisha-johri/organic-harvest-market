const mongoose = require('mongoose');
const env = require('./env');

let memoryServer = null;

/**
 * Connects Mongoose to MONGODB_URI from server/.env.
 * Falls back to an ephemeral in-memory MongoDB instance only when MONGODB_URI is empty
 * (or when NODE_ENV === 'test').
 */
async function connectDB() {
  let uri = env.mongodbUri;
  const usingMemoryFallback = env.nodeEnv === 'test' || !uri;

  if (usingMemoryFallback) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri('greenroots');
    console.log(
      '[DB] MONGODB_URI is empty — falling back to ephemeral in-memory MongoDB (data will not persist across restarts)'
    );
  }

  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(uri);
  console.log(`[DB] Connected: ${conn.connection.host}/${conn.connection.name}`);
  return { conn, isInMemory: usingMemoryFallback };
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
