import mongoose from 'mongoose';

export function validateObjectId(paramName = 'id') {
  return (req, res, next) => {
    if (!mongoose.isObjectIdOrHexString(req.params[paramName])) {
      const error = new Error(`Invalid ${paramName}`);
      error.statusCode = 400;
      return next(error);
    }

    next();
  };
}
