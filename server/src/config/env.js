const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

/**
 * Validates and exports runtime environment configuration.
 * Fails fast if critical secrets are missing outside test mode.
 */
const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || '',
  useInMemoryDb: process.env.USE_IN_MEMORY_DB === 'true',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};

if (!env.jwtSecret) {
  throw new Error('FATAL: JWT_SECRET environment variable is required.');
}

if (!env.useInMemoryDb && !env.mongoUri && env.nodeEnv !== 'test') {
  throw new Error('FATAL: MONGO_URI environment variable is required when USE_IN_MEMORY_DB is not true.');
}

module.exports = env;
