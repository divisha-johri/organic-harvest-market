const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const app = require('./app');
const { seedIfEmpty } = require('../database/seeds/seedData');
const { cancelExpiredUnpaidOrders } = require('./controllers/orderController');

let server;
let expiryCleanupTimer;
let shuttingDown = false;

async function gracefulShutdown(signal, exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;

  console.log(`[Server] Received ${signal}. Shutting down gracefully...`);

  // Force exit if active connections do not drain within 10s
  const forceExitTimer = setTimeout(() => {
    console.error('[Server] Forced exit after shutdown timeout');
    process.exit(1);
  }, 10000);
  forceExitTimer.unref();

  try {
    if (expiryCleanupTimer) {
      clearInterval(expiryCleanupTimer);
      expiryCleanupTimer = null;
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
    clearTimeout(forceExitTimer);
    process.exit(exitCode);
  } catch (err) {
    console.error('[Server] Error during shutdown:', err);
    process.exit(1);
  }
}

process.on('unhandledRejection', (reason) => {
  console.error('[Process] Unhandled Promise Rejection:', reason);
  gracefulShutdown('unhandledRejection', 1);
});

process.on('uncaughtException', (err) => {
  console.error('[Process] Uncaught Exception:', err);
  gracefulShutdown('uncaughtException', 1);
});

process.on('SIGINT', () => gracefulShutdown('SIGINT', 0));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM', 0));

async function startServer() {
  try {
    env.validateRequiredEnv();
    const { isInMemory } = await connectDB();

    // Auto-populate sample data when running on the ephemeral in-memory fallback
    if (isInMemory) {
      await seedIfEmpty();
    }

    server = app.listen(env.port, () => {
      console.log(`[Server] GreenRoots API running on http://localhost:${env.port} (${env.nodeEnv})`);
    });

    // Cancel stale awaiting_payment online orders after 30 minutes and restore stock
    expiryCleanupTimer = setInterval(() => {
      cancelExpiredUnpaidOrders().catch((err) => {
        console.error('[Orders] Unpaid expiry cleanup error:', err.message);
      });
    }, 60 * 1000);
    expiryCleanupTimer.unref();

    server.on('error', async (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`Port ${env.port} is in use. Run npm run stop, then npm run dev`);
        await disconnectDB().catch(() => {});
        process.exit(1);
      }
      console.error('[Server] HTTP server error:', err);
      gracefulShutdown('serverError', 1);
    });
  } catch (err) {
    console.error('[Server] Startup failure:', err.message);
    await disconnectDB().catch(() => {});
    process.exit(1);
  }
}

startServer();
