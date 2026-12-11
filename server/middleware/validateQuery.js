import mongoose from 'mongoose';
import { httpError } from '../utils/httpError.js';

export function validateQuery({ enums = {}, objectIds = [] }) {
  return (req, res, next) => {
    for (const [field, values] of Object.entries(enums)) {
      const value = req.query[field];
      if (value !== undefined && (typeof value !== 'string' || !values.includes(value))) {
        return next(httpError(400, `Invalid ${field} filter`));
      }
    }

    for (const field of objectIds) {
      const value = req.query[field];
      if (value !== undefined && (typeof value !== 'string' || !mongoose.isObjectIdOrHexString(value))) {
        return next(httpError(400, `Invalid ${field} filter`));
      }
    }

    if (req.query.search !== undefined &&
      (typeof req.query.search !== 'string' || req.query.search.length > 100)) {
      return next(httpError(400, 'Search must be a string no longer than 100 characters'));
    }

    next();
  };
}
