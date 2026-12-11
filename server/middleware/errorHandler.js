export function notFoundHandler(req, res, next) {
  res.status(404);
  next(new Error(`Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(error, req, res, next) {
  let statusCode = error.statusCode || error.status || (res.statusCode !== 200 ? res.statusCode : 500);
  let message = error.message || 'Internal server error';
  let details = error.details;

  if (error.name === 'ValidationError') {
    statusCode = 400;
    message = 'Request validation failed';
    details = Object.values(error.errors).map(item => item.message);
  } else if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Malformed JSON request body';
  } else if (error.name === 'CastError' || error.code === 11000) {
    statusCode = 400;
    message = error.code === 11000 ? 'A record with these values already exists' : 'Invalid value';
  } else if (statusCode >= 500) {
    message = 'Internal server error';
  }

  res.status(statusCode).json({
    success: false,
    error: {
      message: statusCode >= 500 ? 'Internal server error' : message,
      ...(details ? { details } : {})
    }
  });
}
