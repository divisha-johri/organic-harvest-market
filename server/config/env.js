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
  get googleClientId() {
    return (process.env.GOOGLE_CLIENT_ID || '').trim();
  },
  get isGoogleOAuthConfigured() {
    return Boolean(this.googleClientId);
  },
  validateRequiredEnv() {
    const missing = [];
    if (!this.jwtSecret) {
      missing.push('JWT_SECRET');
    }
    if (this.nodeEnv === 'production') {
      if (!this.mongodbUri) missing.push('MONGODB_URI');
      if (!String(process.env.CLIENT_URL || '').trim()) missing.push('CLIENT_URL');
    }

    if (missing.length > 0) {
      throw new Error(
        `FATAL: Missing required environment variable(s) for ${this.nodeEnv} mode: ${missing.join(', ')}`
      );
    }

    if (!this.isRazorpayConfigured && this.nodeEnv !== 'test') {
      console.warn(
        '[Config] RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET not configured; online payment will be disabled (COD active).'
      );
    }
  },
};

if (!env.jwtSecret) {
  throw new Error('FATAL: JWT_SECRET environment variable is required.');
}

module.exports = env;
