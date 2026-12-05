const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');

const env = require('./config/env');
const authRoutes = require('./routes/authRoutes');
const farmRoutes = require('./routes/farmRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { productReviewRouter, reviewRouter } = require('./routes/reviewRoutes');
const { sendResponse } = require('./utils/apiResponse');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

// Security & request parsing middleware
app.use(helmet());
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

if (env.nodeEnv === 'development') {
  app.use(morgan('dev'));
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  sendResponse(res, 200, true, 'GreenRoots API is healthy', {
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
  });
});

// Domain routes
app.use('/api/auth', authRoutes);
app.use('/api/farms', farmRoutes);
app.use('/api/products/:id/reviews', productReviewRouter);
app.use('/api/products', productRoutes);
app.use('/api/reviews', reviewRouter);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);

// 404 & centralized error handling
app.use(notFound);
app.use(errorHandler);

module.exports = app;
