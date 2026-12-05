const jwt = require('jsonwebtoken');
const env = require('../config/env');

const COOKIE_NAME = 'greenroots_token';

/**
 * Generates a signed JWT containing user ID and role.
 */
function signToken(user) {
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

/**
 * Verifies a JWT string and returns the decoded payload.
 */
function verifyToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

/**
 * Sets an httpOnly authentication cookie on the response.
 */
function setTokenCookie(res, token) {
  const isProd = env.nodeEnv === 'production';
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'strict' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
}

/**
 * Clears the authentication cookie.
 */
function clearTokenCookie(res) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: env.nodeEnv === 'production' ? 'strict' : 'lax',
  });
}

module.exports = {
  COOKIE_NAME,
  signToken,
  verifyToken,
  setTokenCookie,
  clearTokenCookie,
};
