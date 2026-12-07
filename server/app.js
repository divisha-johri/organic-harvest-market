const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');

const env = require('./config/env');
const authRoutes = require('./routes/authRoutes');
const farmRoutes = require('./routes/farmRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const couponRoutes = require('./routes/couponRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { productReviewRouter, reviewRouter } = require('./routes/reviewRoutes');
const { sendResponse } = require('./utils/apiResponse');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const DB_READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

const REQUEST_TIMEOUT_MS = 15000;

const app = express();
app.set('trust proxy', 1);

const parsedClientOrigins = String(env.clientUrl || '')
  .split(',')
  .map((url) => url.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const ALLOWED_ORIGINS = Array.from(
  new Set([
    ...parsedClientOrigins,
    ...(env.nodeEnv !== 'production' ? ['http://localhost:5173'] : []),
  ])
);

// Security, compression, and request parsing middleware
app.use(helmet());
app.use(compression());
app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin/CLI tools (no Origin header) and configured frontend origins
      if (!origin) {
        return callback(null, true);
      }
      const normalizedOrigin = origin.replace(/\/+$/, '');
      if (ALLOWED_ORIGINS.includes(normalizedOrigin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);
app.use(
  express.json({
    limit: '1mb',
    verify: (req, res, buf) => {
      req.rawBody = buf;
    },
  })
);
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Enforce per-request timeout so hung requests fail cleanly instead of exhausting sockets
app.use((req, res, next) => {
  req.setTimeout(REQUEST_TIMEOUT_MS);
  const timer = setTimeout(() => {
    if (!res.headersSent) {
      sendResponse(res, 503, false, 'Request timed out. Please try again.', null);
    }
  }, REQUEST_TIMEOUT_MS);

  const clear = () => clearTimeout(timer);
  res.on('finish', clear);
  res.on('close', clear);
  next();
});

if (env.nodeEnv === 'development') {
  app.use(morgan('dev'));
}

// Health check endpoint including MongoDB connection status
app.get('/api/health', (req, res) => {
  const readyState = mongoose.connection.readyState;
  const dbStatus = DB_READY_STATES[readyState] || 'unknown';
  const isHealthy = readyState === 1;

  sendResponse(
    res,
    isHealthy ? 200 : 503,
    isHealthy,
    isHealthy ? 'GreenRoots API is healthy' : 'Database connection is unavailable',
    {
      environment: env.nodeEnv,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      database: {
        status: dbStatus,
        readyState,
      },
    }
  );
});

// Domain routes
app.use('/api/auth', authRoutes);
app.use('/api/farms', farmRoutes);
app.use('/api/products/:id/reviews', productReviewRouter);
app.use('/api/products', productRoutes);
app.use('/api/reviews', reviewRouter);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/admin', adminRoutes);

// 404 & centralized error handling
app.use(notFound);
app.use(errorHandler);

module.exports = app;
