const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const app = require('./app');
const { seedIfEmpty } = require('../database/seeds/seedData');

let server;

async function startServer() {
  try {
    const { isInMemory } = await connectDB();

    // Auto-populate sample data when running on the ephemeral in-memory fallback
    if (isInMemory) {
      await seedIfEmpty();
    }

    server = app.listen(env.port, () => {
      console.log(`[Server] GreenRoots API running on http://localhost:${env.port} (${env.nodeEnv})`);
    });
  } catch (err) {
    console.error('[Server] Startup failure:', err);
    process.exit(1);
  }
}

async function gracefulShutdown(signal) {
  console.log(`[Server] Received ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  } else {
    await disconnectDB();
    process.exit(0);
  }
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

startServer();
