const jwt = require('jsonwebtoken');
const env = require('../config/env');

function signAccessToken(payload, { rememberMe = false } = {}) {
  const expiresIn = rememberMe ? env.jwtExpiresRemember : env.jwtExpiresIn;
  return jwt.sign(payload, env.jwtSecret, { expiresIn });
}

function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

module.exports = {
  signAccessToken,
  verifyAccessToken,
};
