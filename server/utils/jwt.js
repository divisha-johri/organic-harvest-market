const jwt = require('jsonwebtoken');
const env = require('../config/env');

const COOKIE_NAME = 'greenroots_token';

/**
 * Generates a signed JWT containing user ID and role.
 */
function signToken(user, { rememberMe = true } = {}) {
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    env.jwtSecret,
    { expiresIn: rememberMe ? env.jwtExpiresIn : '1d' }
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
function setTokenCookie(res, token, { rememberMe = true } = {}) {
  const isProd = env.nodeEnv === 'production';
  const cookieOpts = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  };
  if (rememberMe) {
    cookieOpts.maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days
  }
  res.cookie(COOKIE_NAME, token, cookieOpts);
}

/**
 * Clears the authentication cookie using matching path, secure, and sameSite attributes.
 */
function clearTokenCookie(res) {
  const isProd = env.nodeEnv === 'production';
  const cookieOpts = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  };
  res.clearCookie(COOKIE_NAME, cookieOpts);
  res.cookie(COOKIE_NAME, '', { ...cookieOpts, expires: new Date(0) });
}

module.exports = {
  COOKIE_NAME,
  signToken,
  verifyToken,
  setTokenCookie,
  clearTokenCookie,
};
