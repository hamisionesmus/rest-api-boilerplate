/**
 * JWT Utilities
 * Token generation, verification, and management
 */

const jwt = require('jsonwebtoken');
const crypto = require('crypto');

/**
 * Generate JWT access token
 * @param {string} userId - User ID
 * @param {string} role - User role
 * @returns {string} JWT token
 */
const generateToken = (userId, role = 'user') => {
  const payload = {
    id: userId,
    role: role,
    type: 'access',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + (parseInt(process.env.JWT_EXPIRE) || 3600) // Default 1 hour
  };

  return jwt.sign(payload, process.env.JWT_SECRET, {
    algorithm: 'HS256'
  });
};

/**
 * Generate JWT refresh token
 * @param {string} userId - User ID
 * @returns {string} Refresh token
 */
const generateRefreshToken = (userId) => {
  const payload = {
    id: userId,
    type: 'refresh',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60) // 7 days
  };

  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET, {
    algorithm: 'HS256'
  });
};

/**
 * Verify JWT token
 * @param {string} token - JWT token
 * @param {string} type - Token type ('access' or 'refresh')
 * @returns {Object|null} Decoded payload or null if invalid
 */
const verifyToken = (token, type = 'access') => {
  try {
    const secret = type === 'refresh' && process.env.JWT_REFRESH_SECRET
      ? process.env.JWT_REFRESH_SECRET
      : process.env.JWT_SECRET;

    const decoded = jwt.verify(token, secret, {
      algorithms: ['HS256']
    });

    // Additional validation
    if (decoded.type !== type) {
      throw new Error('Token type mismatch');
    }

    return decoded;
  } catch (error) {
    // Log error in production
    if (process.env.NODE_ENV === 'development') {
      console.error('JWT verification error:', error.message);
    }
    return null;
  }
};

/**
 * Decode JWT token without verification
 * @param {string} token - JWT token
 * @returns {Object|null} Decoded payload or null if invalid
 */
const decodeToken = (token) => {
  try {
    return jwt.decode(token, { complete: true });
  } catch (error) {
    return null;
  }
};

/**
 * Extract token from Authorization header
 * @param {string} authHeader - Authorization header value
 * @returns {string|null} Token or null if not found
 */
const extractTokenFromHeader = (authHeader) => {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  return authHeader.substring(7); // Remove 'Bearer ' prefix
};

/**
 * Generate secure random token
 * @param {number} length - Token length in bytes (default: 32)
 * @returns {string} Hex-encoded token
 */
const generateSecureToken = (length = 32) => {
  return crypto.randomBytes(length).toString('hex');
};

/**
 * Generate token with expiration
 * @param {Object} payload - Token payload
 * @param {number} expiresIn - Expiration time in seconds
 * @returns {string} JWT token
 */
const generateTokenWithExpiration = (payload, expiresIn = 3600) => {
  const tokenPayload = {
    ...payload,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + expiresIn
  };

  return jwt.sign(tokenPayload, process.env.JWT_SECRET, {
    algorithm: 'HS256'
  });
};

/**
 * Refresh access token using refresh token
 * @param {string} refreshToken - Refresh token
 * @returns {Object|null} New tokens or null if invalid
 */
const refreshAccessToken = (refreshToken) => {
  const decoded = verifyToken(refreshToken, 'refresh');

  if (!decoded) {
    return null;
  }

  // Generate new access token
  const newAccessToken = generateToken(decoded.id, decoded.role);

  return {
    accessToken: newAccessToken,
    refreshToken: refreshToken, // Could rotate refresh token
    expiresIn: parseInt(process.env.JWT_EXPIRE) || 3600
  };
};

/**
 * Get token expiration time
 * @param {string} token - JWT token
 * @returns {Date|null} Expiration date or null if invalid
 */
const getTokenExpiration = (token) => {
  const decoded = decodeToken(token);

  if (!decoded || !decoded.payload.exp) {
    return null;
  }

  return new Date(decoded.payload.exp * 1000);
};

/**
 * Check if token is expired
 * @param {string} token - JWT token
 * @returns {boolean} True if expired
 */
const isTokenExpired = (token) => {
  const expiration = getTokenExpiration(token);

  if (!expiration) {
    return true;
  }

  return expiration < new Date();
};

/**
 * Get token remaining time
 * @param {string} token - JWT token
 * @returns {number|null} Remaining seconds or null if invalid/expired
 */
const getTokenRemainingTime = (token) => {
  const expiration = getTokenExpiration(token);

  if (!expiration) {
    return null;
  }

  const now = new Date();
  const remaining = Math.floor((expiration - now) / 1000);

  return Math.max(0, remaining);
};

/**
 * Blacklist token (for logout)
 * In production, you'd store this in Redis/database
 */
const tokenBlacklist = new Set();

/**
 * Add token to blacklist
 * @param {string} token - Token to blacklist
 */
const blacklistToken = (token) => {
  tokenBlacklist.add(token);

  // In production, set expiration based on token's exp claim
  const expiration = getTokenExpiration(token);
  if (expiration) {
    const ttl = Math.floor((expiration - new Date()) / 1000);
    // Store in Redis with TTL
    // redisClient.setex(`blacklist:${token}`, ttl, '1');
  }
};

/**
 * Check if token is blacklisted
 * @param {string} token - Token to check
 * @returns {boolean} True if blacklisted
 */
const isTokenBlacklisted = (token) => {
  return tokenBlacklist.has(token);
  // In production: return redisClient.exists(`blacklist:${token}`);
};

/**
 * Clean expired tokens from blacklist
 * In production, this would be handled by Redis TTL
 */
const cleanExpiredTokens = () => {
  // This is a simplified version
  // In production, Redis TTL handles this automatically
  const now = new Date();

  for (const token of tokenBlacklist) {
    if (isTokenExpired(token)) {
      tokenBlacklist.delete(token);
    }
  }
};

// Clean expired tokens every hour
setInterval(cleanExpiredTokens, 60 * 60 * 1000);

module.exports = {
  generateToken,
  generateRefreshToken,
  verifyToken,
  decodeToken,
  extractTokenFromHeader,
  generateSecureToken,
  generateTokenWithExpiration,
  refreshAccessToken,
  getTokenExpiration,
  isTokenExpired,
  getTokenRemainingTime,
  blacklistToken,
  isTokenBlacklisted
};