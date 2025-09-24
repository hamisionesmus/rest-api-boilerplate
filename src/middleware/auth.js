/**
 * Authentication Middleware
 * JWT token verification and role-based access control
 */

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const logger = require('../utils/logger');

/**
 * Verify JWT token and attach user to request
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const authenticate = async (req, res, next) => {
  try {
    let token;

    // Extract token from header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.'
      });
    }

    try {
      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Get user from database
      const user = await User.findById(decoded.id).select('-password');

      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Token is not valid. User not found.'
        });
      }

      // Check if user is active
      if (!user.isActive) {
        return res.status(401).json({
          success: false,
          message: 'Account is deactivated.'
        });
      }

      // Attach user to request
      req.user = {
        id: user._id,
        email: user.email,
        role: user.role,
        firstName: user.firstName,
        lastName: user.lastName
      };

      next();

    } catch (tokenError) {
      logger.warn('Token verification failed:', tokenError.message);
      return res.status(401).json({
        success: false,
        message: 'Token is not valid.'
      });
    }

  } catch (error) {
    logger.error('Authentication middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Authentication failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Authorize based on user roles
 * @param {...string} roles - Allowed roles
 * @returns {Function} Middleware function
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Role '${req.user.role}' is not authorized to access this resource`
      });
    }

    next();
  };
};

/**
 * Check if user owns the resource or is admin
 * @param {string} userIdField - Field name containing user ID in request params
 * @returns {Function} Middleware function
 */
const ownerOrAdmin = (userIdField = 'userId') => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    // Admin can access any resource
    if (req.user.role === 'admin') {
      return next();
    }

    // Check if user owns the resource
    const resourceUserId = req.params[userIdField] || req.body[userIdField];

    if (!resourceUserId) {
      return res.status(400).json({
        success: false,
        message: 'Resource user ID not found'
      });
    }

    if (resourceUserId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only access your own resources.'
      });
    }

    next();
  };
};

/**
 * Optional authentication - doesn't fail if no token
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const optionalAuth = async (req, res, next) => {
  try {
    let token;

    // Extract token from header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (token) {
      try {
        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Get user from database
        const user = await User.findById(decoded.id).select('-password');

        if (user && user.isActive) {
          // Attach user to request
          req.user = {
            id: user._id,
            email: user.email,
            role: user.role,
            firstName: user.firstName,
            lastName: user.lastName
          };
        }
      } catch (tokenError) {
        // Ignore token errors for optional auth
        logger.debug('Optional token verification failed:', tokenError.message);
      }
    }

    next();

  } catch (error) {
    logger.error('Optional authentication error:', error);
    // Don't fail for optional auth
    next();
  }
};

/**
 * Rate limiting for authenticated users
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const rateLimitAuthenticated = (req, res, next) => {
  if (!req.user) {
    return next();
  }

  // Different limits based on user role
  const limits = {
    admin: 1000,    // requests per hour
    moderator: 500,
    user: 100
  };

  const userLimit = limits[req.user.role] || limits.user;

  // In a real implementation, you'd use a rate limiter like express-rate-limit
  // with Redis or memory store to track requests per user

  // For now, just pass through
  next();
};

/**
 * Log user activity
 * @param {string} action - Action being performed
 * @returns {Function} Middleware function
 */
const logActivity = (action) => {
  return (req, res, next) => {
    if (req.user) {
      logger.info(`User activity: ${req.user.email} - ${action}`, {
        userId: req.user.id,
        email: req.user.email,
        role: req.user.role,
        action: action,
        method: req.method,
        url: req.originalUrl,
        ip: req.ip,
        userAgent: req.get('User-Agent')
      });
    }

    next();
  };
};

/**
 * Check if user has verified email
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const requireEmailVerification = async (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required'
    });
  }

  try {
    const user = await User.findById(req.user.id);

    if (!user.isEmailVerified) {
      return res.status(403).json({
        success: false,
        message: 'Email verification required'
      });
    }

    next();
  } catch (error) {
    logger.error('Email verification check error:', error);
    res.status(500).json({
      success: false,
      message: 'Verification check failed'
    });
  }
};

/**
 * Two-factor authentication check
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const require2FA = async (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required'
    });
  }

  // Check if 2FA is enabled for user
  try {
    const user = await User.findById(req.user.id);

    if (user.twoFactorEnabled) {
      // In a real implementation, you'd verify the 2FA token
      // For now, assume it's provided in a custom header
      const twoFactorToken = req.headers['x-2fa-token'];

      if (!twoFactorToken) {
        return res.status(403).json({
          success: false,
          message: 'Two-factor authentication required'
        });
      }

      // Verify 2FA token (simplified)
      // const isValid = await verify2FAToken(user.id, twoFactorToken);
      // if (!isValid) {
      //   return res.status(403).json({
      //     success: false,
      //     message: 'Invalid two-factor authentication token'
      //   });
      // }
    }

    next();
  } catch (error) {
    logger.error('2FA check error:', error);
    res.status(500).json({
      success: false,
      message: 'Two-factor authentication check failed'
    });
  }
};

/**
 * API key authentication for service-to-service calls
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const apiKeyAuth = (req, res, next) => {
  const apiKey = req.headers['x-api-key'] || req.query.api_key;

  if (!apiKey) {
    return res.status(401).json({
      success: false,
      message: 'API key required'
    });
  }

  // In a real implementation, you'd validate against a database
  const validApiKeys = process.env.VALID_API_KEYS ? process.env.VALID_API_KEYS.split(',') : [];

  if (!validApiKeys.includes(apiKey)) {
    return res.status(403).json({
      success: false,
      message: 'Invalid API key'
    });
  }

  // Attach API key info to request
  req.apiKey = {
    key: apiKey,
    authenticated: true
  };

  next();
};

/**
 * Combined authentication middleware
 * Supports both JWT and API key authentication
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const flexibleAuth = async (req, res, next) => {
  // Try API key first
  const apiKey = req.headers['x-api-key'] || req.query.api_key;

  if (apiKey) {
    return apiKeyAuth(req, res, next);
  }

  // Fall back to JWT authentication
  return authenticate(req, res, next);
};

module.exports = {
  authenticate,
  authorize,
  ownerOrAdmin,
  optionalAuth,
  rateLimitAuthenticated,
  logActivity,
  requireEmailVerification,
  require2FA,
  apiKeyAuth,
  flexibleAuth
};