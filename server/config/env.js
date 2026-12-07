const dotenv = require('dotenv');
const path = require('path');

dotenv.config({
  path: path.resolve(__dirname, '../.env'),
  override: process.env.NODE_ENV !== 'test',
});

/**
 * Validates and exports runtime environment configuration.
 * Fails fast if JWT_SECRET is missing.
 */
const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  get mongodbUri() {
    return (process.env.MONGODB_URI || '').trim();
  },
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  get razorpayKeyId() {
    return (process.env.RAZORPAY_KEY_ID || '').trim();
  },
  get razorpayKeySecret() {
    return (process.env.RAZORPAY_KEY_SECRET || '').trim();
  },
  get razorpayWebhookSecret() {
    return (process.env.RAZORPAY_WEBHOOK_SECRET || this.razorpayKeySecret || '').trim();
  },
  get isRazorpayConfigured() {
    return Boolean(this.razorpayKeyId && this.razorpayKeySecret);
  },
};

if (!env.jwtSecret) {
  throw new Error('FATAL: JWT_SECRET environment variable is required.');
}

module.exports = env;
