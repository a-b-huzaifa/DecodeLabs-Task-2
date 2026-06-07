// Authentication & Authorization middlewares for the KICKVAULT mock security layer.
// Decodes mock tokens structured as 'mock-token:email:role' to verify user claims.

export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      status: 401,
      error: 'Unauthorized',
      message: 'Authentication required. Please log in first.'
    });
  }

  const token = authHeader.split(' ')[1];
  const parts = token.split(':');
  
  if (parts[0] !== 'mock-token' || parts.length < 3) {
    return res.status(401).json({
      status: 401,
      error: 'Unauthorized',
      message: 'Invalid or malformed authentication token.'
    });
  }

  const email = parts[1];
  const role = parts[2];

  // Attach credentials to request object
  req.user = { email, role };
  next();
}

export function requireAdmin(req, res, next) {
  requireAuth(req, res, (err) => {
    if (err) return next(err);

    if (req.user.role !== 'admin') {
      return res.status(403).json({
        status: 403,
        error: 'Forbidden',
        message: 'Access denied. Administrative privileges are required to perform this action.'
      });
    }
    next();
  });
}
