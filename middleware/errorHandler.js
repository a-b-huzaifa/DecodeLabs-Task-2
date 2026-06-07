// Global Error Handler Middleware (Autonomic defense & self-healing helper)
// Prevents node server from crashing, logging error stack details and returning 500 error.

export function errorHandler(err, req, res, next) {
  console.error("Uncaught Server Error Stack:", err);

  const status = err.status || 500;
  const response = {
    status,
    error: err.name || 'Internal Server Error',
    message: err.message || 'An unexpected error occurred on the server.'
  };

  // If in development mode, reveal stack trace for easier debugging
  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
  }

  res.status(status).json(response);
}
