const createApp = require('./app');
const connectDB = require('./db');
const createModel = require('./model');
const { setupAuth, protect } = require('./auth');
const createCRUDRoutes = require('./routes');
const { AppError } = require('./errors');
const { rateLimiter, requestLogger, asyncHandler } = require('./middleware');

module.exports = {
  createApp,
  connectDB,
  createModel,
  setupAuth,
  protect,
  createCRUDRoutes,
  AppError,
  rateLimiter,
  requestLogger,
  asyncHandler
};
