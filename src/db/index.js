const mongoose = require('mongoose');
const { AppError } = require('../errors');

async function connectDB(uri, options = {}) {
  if (!uri) {
    throw new AppError('MongoDB connection URI is required', 500);
  }

  const config = {
    useNewUrlParser: true,
    useUnifiedTopology: true,
    ...options.connectionOptions
  };

  let retries = Number.isFinite(options.retries) ? options.retries : 5;
  const retryDelay = Number.isFinite(options.retryDelay) ? options.retryDelay : 3000;

  mongoose.connection.on('connected', () => {
    console.log('MongoDB connected');
  });

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB connection error:', err.message || err);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected');
  });

  async function attemptConnection() {
    try {
      await mongoose.connect(uri, config);
      return mongoose.connection;
    } catch (error) {
      if (retries > 0) {
        retries -= 1;
        console.warn(`MongoDB connection failed. Retrying in ${retryDelay}ms... (${retries} attempts left)`);
        await new Promise((resolve) => setTimeout(resolve, retryDelay));
        return attemptConnection();
      }
      throw new AppError(`MongoDB connection failed: ${error.message}`, 500);
    }
  }

  return attemptConnection();
}

module.exports = connectDB;
