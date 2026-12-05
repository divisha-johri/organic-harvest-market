const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const app = require('./app');
const { seedIfEmpty } = require('./seed/seedData');

let server;

async function startServer() {
  try {
    await connectDB();

    // Auto-populate sample farms, produce, and configured dev users for ephemeral in-memory DB
    if (env.useInMemoryDb) {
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
