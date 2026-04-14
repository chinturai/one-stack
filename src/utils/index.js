function sanitizeObject(value) {
  if (value === null || value === undefined) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map(sanitizeObject);
  }

  if (typeof value === 'object') {
    return Object.keys(value).reduce((acc, key) => {
      if (key.startsWith('$') || key.includes('.')) {
        return acc;
      }

      acc[key] = sanitizeObject(value[key]);
      return acc;
    }, {});
  }

  return value;
}

function escapeRegExp(string) {
  return String(string).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  sanitizeObject,
  escapeRegExp
};
