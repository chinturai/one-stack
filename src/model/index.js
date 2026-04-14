const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

function createModel(name, schemaDefinition, options = {}) {
  if (!name || !schemaDefinition) {
    throw new Error('Model name and schema definition are required');
  }

  const {
    timestamps = true,
    hashPassword = false,
    indexes = [],
    hooks = {},
    schemaOptions = {}
  } = options;

  const schema = new mongoose.Schema(schemaDefinition, {
    timestamps,
    ...schemaOptions
  });

  schema.set('toJSON', {
    virtuals: true,
    versionKey: false,
    transform(doc, ret) {
      ret.id = ret._id;
      delete ret._id;
      delete ret.password;
      return ret;
    }
  });

  schema.set('toObject', {
    virtuals: true,
    versionKey: false,
    transform(doc, ret) {
      delete ret.password;
      return ret;
    }
  });

  if (hashPassword) {
    schema.pre('save', async function onSave(next) {
      if (!this.isModified('password') || !this.password) {
        return next();
      }

      try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        return next();
      } catch (error) {
        return next(error);
      }
    });
  }

  if (Array.isArray(indexes)) {
    indexes.forEach((index) => {
      schema.index(index);
    });
  }

  if (hooks && typeof hooks === 'object') {
    Object.entries(hooks).forEach(([type, methods]) => {
      if (typeof methods !== 'object') {
        return;
      }
      Object.entries(methods).forEach(([hookName, hookHandler]) => {
        if (typeof hookHandler === 'function' && ['pre', 'post'].includes(type)) {
          schema[type](hookName, hookHandler);
        }
      });
    });
  }

  return mongoose.models[name] || mongoose.model(name, schema);
}

module.exports = createModel;
