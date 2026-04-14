const express = require('express');
const { AppError } = require('../errors');
const { asyncHandler } = require('../middleware');
const { sanitizeObject, escapeRegExp } = require('../utils');

function createCRUDRoutes(app, basePath, model, options = {}) {
  if (!app || !basePath || !model) {
    throw new Error('app, basePath, and model are required');
  }

  const router = express.Router();
  const resourceName = model.modelName || 'Resource';
  const searchFields = Array.isArray(options.searchFields)
    ? options.searchFields
    : ['name', 'title', 'email'];

  function buildQuery(req) {
    const query = sanitizeObject(req.query);
    const { page = 1, limit = 10, sort = '-createdAt', search, ...filters } = query;
    const filter = { ...filters };

    if (search) {
      const regex = new RegExp(escapeRegExp(search), 'i');
      filter.$or = searchFields.map((field) => ({ [field]: regex }));
    }

    return {
      filter,
      page: Math.max(1, Number(page) || 1),
      limit: Math.max(1, Number(limit) || 10),
      sort
    };
  }

  router.get(
    '/',
    asyncHandler(async (req, res) => {
      const { filter, page, limit, sort } = buildQuery(req);
      const [data, total] = await Promise.all([
        model.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
        model.countDocuments(filter)
      ]);

      res.json({
        success: true,
        data,
        meta: {
          page,
          limit,
          total
        }
      });
    })
  );

  router.get(
    '/:id',
    asyncHandler(async (req, res) => {
      const document = await model.findById(req.params.id).lean();
      if (!document) {
        throw new AppError(`${resourceName} not found`, 404);
      }

      res.json({ success: true, data: document });
    })
  );

  router.post(
    '/',
    asyncHandler(async (req, res) => {
      const payload = sanitizeObject(req.body);
      if (typeof options.beforeCreate === 'function') {
        await options.beforeCreate(req);
      }

      const document = await model.create(payload);

      if (typeof options.afterCreate === 'function') {
        await options.afterCreate(document);
      }

      res.status(201).json({ success: true, data: document });
    })
  );

  router.put(
    '/:id',
    asyncHandler(async (req, res) => {
      const payload = sanitizeObject(req.body);
      if (typeof options.beforeUpdate === 'function') {
        await options.beforeUpdate(req);
      }

      const document = await model.findByIdAndUpdate(req.params.id, payload, {
        new: true,
        runValidators: true
      });

      if (!document) {
        throw new AppError(`${resourceName} not found`, 404);
      }

      res.json({ success: true, data: document });
    })
  );

  router.delete(
    '/:id',
    asyncHandler(async (req, res) => {
      if (typeof options.beforeDelete === 'function') {
        await options.beforeDelete(req);
      }

      const document = await model.findByIdAndDelete(req.params.id).lean();
      if (!document) {
        throw new AppError(`${resourceName} not found`, 404);
      }

      if (typeof options.afterDelete === 'function') {
        await options.afterDelete(document);
      }

      res.json({ success: true, data: document });
    })
  );

  app.use(basePath, router);
  return router;
}

module.exports = createCRUDRoutes;
