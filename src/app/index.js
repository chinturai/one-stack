const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const { errorHandler, AppError } = require('../errors');

function createApp(options = {}) {
  const app = express();
  const env = process.env.NODE_ENV || 'development';

  if (options.trustProxy) {
    app.set('trust proxy', 1);
  }

  app.use(helmet());
  app.use(express.json());
  app.use(cors(options.cors || {}));

  if (options.middleware && Array.isArray(options.middleware)) {
    options.middleware.forEach((middleware) => app.use(middleware));
  }

  if (options.logRequests !== false && env !== 'test') {
    app.use(morgan('dev'));
  }

  const routeContainer = express.Router();
  const originalUse = app.use.bind(app);

  app.use = function (...args) {
    const last = args[args.length - 1];
    const isErrorHandler = typeof last === 'function' && last.length === 4;

    if (!isErrorHandler) {
      routeContainer.use(...args);
      return app;
    }

    return originalUse(...args);
  };

  originalUse(routeContainer);
  originalUse((req, res, next) => {
    next(new AppError('Not Found', 404));
  });

  originalUse(errorHandler);
  return app;
}

module.exports = createApp;
