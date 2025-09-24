/**
 * Logger Utility
 * Structured logging with Winston for different environments
 */

const winston = require('winston');
const path = require('path');
const fs = require('fs');

// Ensure logs directory exists
const logsDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Define log levels
const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
};

// Define colors for each level
const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'blue',
};

// Add colors to winston
winston.addColors(colors);

// Define log format
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.colorize({ all: true })
);

// Console format for development
const consoleFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.colorize({ all: true }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    let metaStr = Object.keys(meta).length ? `\n${JSON.stringify(meta, null, 2)}` : '';
    return `${timestamp} [${level}]: ${message}${metaStr}`;
  })
);

// File format (no colors)
const fileFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

// Create transports
const transports = [];

// Console transport (always enabled)
transports.push(
  new winston.transports.Console({
    level: process.env.LOG_LEVEL || 'debug',
    format: process.env.NODE_ENV === 'production' ? logFormat : consoleFormat,
    handleExceptions: true,
    handleRejections: true,
  })
);

// File transports (only in production or when enabled)
if (process.env.NODE_ENV === 'production' || process.env.ENABLE_FILE_LOGGING === 'true') {
  // Error log file
  transports.push(
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
      format: fileFormat,
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    })
  );

  // Combined log file
  transports.push(
    new winston.transports.File({
      filename: path.join(logsDir, 'combined.log'),
      format: fileFormat,
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    })
  );

  // HTTP requests log
  transports.push(
    new winston.transports.File({
      filename: path.join(logsDir, 'http.log'),
      level: 'http',
      format: fileFormat,
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    })
  );
}

// Create logger instance
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  levels,
  format: logFormat,
  transports,
  exitOnError: false,
});

// Handle uncaught exceptions and unhandled rejections
logger.exceptions.handle(
  new winston.transports.File({
    filename: path.join(logsDir, 'exceptions.log'),
    format: fileFormat
  })
);

logger.rejections.handle(
  new winston.transports.File({
    filename: path.join(logsDir, 'rejections.log'),
    format: fileFormat
  })
);

// Custom logging methods
logger.request = (req, res, responseTime) => {
  const { method, originalUrl, ip } = req;
  const { statusCode } = res;
  const userAgent = req.get('User-Agent') || '';
  const userId = req.user ? req.user.id : 'anonymous';

  logger.http('Request completed', {
    method,
    url: originalUrl,
    statusCode,
    responseTime: `${responseTime}ms`,
    ip,
    userAgent: userAgent.substring(0, 200), // Truncate long user agents
    userId,
    timestamp: new Date().toISOString()
  });
};

logger.auth = (action, userId, details = {}) => {
  logger.info(`Authentication: ${action}`, {
    userId,
    action,
    ...details,
    category: 'auth'
  });
};

logger.security = (event, details = {}) => {
  logger.warn(`Security event: ${event}`, {
    event,
    ...details,
    category: 'security',
    timestamp: new Date().toISOString()
  });
};

logger.performance = (operation, duration, details = {}) => {
  logger.info(`Performance: ${operation}`, {
    operation,
    duration: `${duration}ms`,
    ...details,
    category: 'performance'
  });
};

logger.business = (event, details = {}) => {
  logger.info(`Business event: ${event}`, {
    event,
    ...details,
    category: 'business'
  });
};

// Database operation logging
logger.database = (operation, collection, duration, details = {}) => {
  logger.debug(`Database: ${operation}`, {
    operation,
    collection,
    duration: duration ? `${duration}ms` : undefined,
    ...details,
    category: 'database'
  });
};

// API logging
logger.api = (method, endpoint, statusCode, duration, details = {}) => {
  const level = statusCode >= 400 ? 'warn' : 'info';

  logger.log(level, `API: ${method} ${endpoint}`, {
    method,
    endpoint,
    statusCode,
    duration: `${duration}ms`,
    ...details,
    category: 'api'
  });
};

// Error logging with context
logger.errorWithContext = (error, context = {}) => {
  logger.error('Error occurred', {
    error: {
      message: error.message,
      stack: error.stack,
      name: error.name
    },
    ...context,
    category: 'error'
  });
};

// Request logging middleware
logger.requestMiddleware = (req, res, next) => {
  const start = Date.now();

  // Log request
  logger.http('Request started', {
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    userId: req.user ? req.user.id : 'anonymous'
  });

  // Log response when finished
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.request(req, res, duration);
  });

  next();
};

// Performance monitoring
const performanceMonitor = {
  start: (operation) => {
    return {
      operation,
      startTime: Date.now()
    };
  },

  end: (monitor) => {
    const duration = Date.now() - monitor.startTime;
    logger.performance(monitor.operation, duration);
    return duration;
  }
};

// Export logger and utilities
module.exports = logger;
module.exports.performanceMonitor = performanceMonitor;