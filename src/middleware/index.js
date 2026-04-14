const rateLimit = require('express-rate-limit');

function rateLimiter(options = {}) {
  return rateLimit({
    windowMs: options.windowMs || 15 * 60 * 1000,
    max: Number.isFinite(options.max) ? options.max : 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: options.message || 'Too many requests, please try again later.',
    ...options
  });
}

function requestLogger(options = {}) {
  return (req, res, next) => {
    if (process.env.NODE_ENV === 'test') {
      return next();
    }

    const start = Date.now();
    res.on('finish', () => {
      const duration = Date.now() - start;
      const meta = `${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`;
      if (options.logFn && typeof options.logFn === 'function') {
        options.logFn(meta);
      } else {
        console.log(meta);
      }
    });

    next();
  };
}

function asyncHandler(fn) {
  return function (req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = {
  rateLimiter,
  requestLogger,
  asyncHandler
};
