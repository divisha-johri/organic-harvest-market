const mongoose = require('mongoose');
const env = require('./env');

let memoryServer = null;
let isShuttingDown = false;
let reconnectTimer = null;
let lastUri = null;
let listenersAttached = false;

const MONGO_OPTIONS = {
  maxPoolSize: 20,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
};

function attachConnectionListeners() {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('connected', () => {
    console.log('[DB] Mongoose connection established');
  });

  mongoose.connection.on('reconnected', () => {
    console.log('[DB] Mongoose automatically reconnected');
  });

  mongoose.connection.on('error', (err) => {
    console.error('[DB] Mongoose connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    if (isShuttingDown || env.nodeEnv === 'test' || memoryServer || !lastUri) {
      return;
    }
    console.warn('[DB] Mongoose disconnected. Scheduling reconnect in 5s...');
    if (reconnectTimer) clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(async () => {
      if (isShuttingDown || mongoose.connection.readyState !== 0) return;
      try {
        await mongoose.connect(lastUri, MONGO_OPTIONS);
      } catch (err) {
        console.error('[DB] Reconnect attempt failed:', err.message);
      }
    }, 5000);
  });
}

/**
 * Connects Mongoose to MONGODB_URI from server/.env with connection pooling.
 * Falls back to an ephemeral in-memory MongoDB instance only when MONGODB_URI is empty
 * (or when NODE_ENV === 'test').
 */
async function connectDB() {
  isShuttingDown = false;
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

  lastUri = uri;
  mongoose.set('strictQuery', true);
  attachConnectionListeners();

  const conn = await mongoose.connect(uri, MONGO_OPTIONS);
  console.log(`[DB] Connected: ${conn.connection.host}/${conn.connection.name} (maxPoolSize=${MONGO_OPTIONS.maxPoolSize})`);
  return { conn, isInMemory: usingMemoryFallback };
}

/**
 * Cleanly closes the Mongoose connection and stops any in-memory server.
 */
async function disconnectDB() {
  isShuttingDown = true;
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
