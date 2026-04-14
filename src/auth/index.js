const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { AppError } = require('../errors');
const { asyncHandler } = require('../middleware');
const { sanitizeObject } = require('../utils');

let internalConfig = {};

function generateToken(user, jwtSecret, tokenExpiry) {
  const payload = {
    id: user._id,
    role: user.role || 'user'
  };

  return jwt.sign(payload, jwtSecret, {
    expiresIn: tokenExpiry
  });
}

function verifyToken(token) {
  if (!internalConfig.jwtSecret) {
    throw new AppError('JWT secret is not configured', 500);
  }

  try {
    return jwt.verify(token, internalConfig.jwtSecret);
  } catch (error) {
    throw new AppError('Invalid or expired token', 401);
  }
}

function protect(requiredRole) {
  return asyncHandler(async (req, res, next) => {
    const authHeader = req.headers.authorization || req.headers.Authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication required', 401);
    }

    const token = authHeader.split(' ')[1];
    const payload = verifyToken(token);

    if (!payload || !payload.id) {
      throw new AppError('Invalid authentication token', 401);
    }

    const user = await internalConfig.userModel.findById(payload.id).lean();
    if (!user) {
      throw new AppError('User not found', 404);
    }

    if (requiredRole && user.role !== requiredRole) {
      throw new AppError('Forbidden', 403);
    }

    req.user = user;
    return next();
  });
}

function setupAuth(app, config = {}) {
  if (!app) {
    throw new AppError('Express app instance is required', 500);
  }

  const {
    userModel,
    jwtSecret,
    routes = ['register', 'login', 'me'],
    tokenExpiry = '1h',
    enableRefreshToken = false,
    routePrefix = '/auth',
    handlers = {}
  } = config;

  if (!userModel || !jwtSecret) {
    throw new AppError('userModel and jwtSecret are required', 500);
  }

  internalConfig = {
    userModel,
    jwtSecret,
    tokenExpiry,
    enableRefreshToken
  };

  const router = express.Router();

  const defaultRegister = asyncHandler(async (req, res) => {
    const payload = sanitizeObject(req.body);
    const password = payload.password;

    if (!password) {
      throw new AppError('Password is required', 400);
    }

    const user = new userModel(payload);
    await user.save();

    const token = generateToken(user, jwtSecret, tokenExpiry);
    res.status(201).json({
      success: true,
      data: {
        user: user.toJSON(),
        token
      }
    });
  });

  const defaultLogin = asyncHandler(async (req, res) => {
    const { email, password } = sanitizeObject(req.body);

    if (!email || !password) {
      throw new AppError('Email and password are required', 400);
    }

    const user = await userModel.findOne({ email }).select('+password');
    if (!user || !user.password) {
      throw new AppError('Invalid email or password', 401);
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      throw new AppError('Invalid email or password', 401);
    }

    const token = generateToken(user, jwtSecret, tokenExpiry);
    res.json({
      success: true,
      data: {
        user: user.toJSON(),
        token
      }
    });
  });

  const defaultMe = asyncHandler(async (req, res) => {
    res.json({ success: true, data: req.user });
  });

  const defaultLogout = asyncHandler(async (req, res) => {
    res.json({ success: true, message: 'Logout completed' });
  });

  if (routes.includes('register')) {
    router.post('/register', handlers.register || defaultRegister);
  }

  if (routes.includes('login')) {
    router.post('/login', handlers.login || defaultLogin);
  }

  if (routes.includes('me')) {
    router.get('/me', protect(), handlers.me || defaultMe);
  }

  if (routes.includes('logout')) {
    router.post('/logout', protect(), handlers.logout || defaultLogout);
  }

  app.use(routePrefix, router);
  return {
    protect,
    generateToken: (user) => generateToken(user, jwtSecret, tokenExpiry),
    verifyToken
  };
}

module.exports = {
  setupAuth,
  protect
};
