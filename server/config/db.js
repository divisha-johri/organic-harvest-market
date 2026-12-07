const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

// Ensure server/.env is loaded before reading MONGODB_URI (preserve overrides in test mode)
dotenv.config({
  path: path.resolve(__dirname, '../.env'),
  override: process.env.NODE_ENV !== 'test',
});

const env = require('./env');

let memoryServer = null;
let isShuttingDown = false;
let reconnectTimer = null;
let lastUri = null;
let listenersAttached = false;

const INITIAL_CONNECT_ATTEMPTS = 3;
const INITIAL_RETRY_DELAY_MS = 5000;

const MONGO_OPTIONS = {
  maxPoolSize: 20,
  serverSelectionTimeoutMS: 20000,
  connectTimeoutMS: 20000,
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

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
    if (isShuttingDown || process.env.NODE_ENV === 'test' || memoryServer || !lastUri) {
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
 * Connects Mongoose to MONGODB_URI from server/.env with connection pooling
 * and 3 initial retry attempts (5s apart). Falls back to ephemeral in-memory
 * MongoDB only when MONGODB_URI is empty (or when NODE_ENV === 'test').
 */
async function connectDB() {
  isShuttingDown = false;
  let uri = (process.env.MONGODB_URI || env.mongodbUri || '').trim();
  const usingMemoryFallback = process.env.NODE_ENV === 'test' || !uri;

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

  const maxAttempts = usingMemoryFallback ? 1 : INITIAL_CONNECT_ATTEMPTS;
  let lastError = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const conn = await mongoose.connect(uri, MONGO_OPTIONS);
      attachConnectionListeners();
      console.log(
        `[DB] Connected: ${conn.connection.host}/${conn.connection.name} (maxPoolSize=${MONGO_OPTIONS.maxPoolSize})`
      );
      return { conn, isInMemory: usingMemoryFallback };
    } catch (err) {
      lastError = err;
      await mongoose.disconnect().catch(() => {});
      if (attempt < maxAttempts) {
        console.warn(
          `[DB] Connection attempt ${attempt}/${maxAttempts} failed (${err.message}). Retrying in ${INITIAL_RETRY_DELAY_MS / 1000}s...`
        );
        await sleep(INITIAL_RETRY_DELAY_MS);
      }
    }
  }

  console.error(
    `[DB] Could not connect to MongoDB Atlas/server after ${maxAttempts} attempts. Check MONGODB_URI in server/.env and your Atlas Network Access IP allow-list.`
  );
  throw lastError;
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
