const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { getDb } = require('../db/connection');

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: 0,
      status: 'error',
      message: 'Authentication required',
    });
  }
  const token = authHeader.slice(7).trim();
  try {
    const payload = jwt.verify(token, env.jwtAccessSecret);
    const db = getDb();
    const user = db
      .prepare('SELECT id, name, email, phone, role, city, latitude, longitude, is_active FROM users WHERE id = ?')
      .get(payload.sub);
    if (!user || !user.is_active) {
      return res.status(401).json({
        success: 0,
        status: 'Token is Expired',
        message: 'Session invalid or account deactivated',
      });
    }
    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: 0,
        status: 'Token is Expired',
        message: 'Token is Expired',
      });
    }
    return res.status(401).json({
      success: 0,
      status: 'error',
      message: 'Invalid token',
    });
  }
}

function optionalAuth(req, _res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return next();
  }
  const token = authHeader.slice(7).trim();
  try {
    const payload = jwt.verify(token, env.jwtAccessSecret);
    const db = getDb();
    const user = db
      .prepare('SELECT id, name, email, phone, role, city, latitude, longitude, is_active FROM users WHERE id = ?')
      .get(payload.sub);
    if (user && user.is_active) {
      req.user = user;
    }
  } catch (_err) {
    // Optional auth ignores invalid/expired token
  }
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: 0,
        status: 'error',
        message: 'Authentication required',
      });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: 0,
        status: 'error',
        message: 'Forbidden: insufficient permissions',
      });
    }
    next();
  };
}

module.exports = {
  authenticate,
  optionalAuth,
  requireRole,
};
