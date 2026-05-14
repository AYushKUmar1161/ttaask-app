const { verifyToken, verifyAccessToken } = require('../utils/jwt');
const { errorResponse } = require('../utils/errors');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

/**
 * Middleware: Verify JWT token and attach req.user
 */
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7)
      : null;

    if (!token) {
      return errorResponse(res, 'Access token required', 401);
    }

    const decoded = (() => {
      try {
        return verifyAccessToken(token);
      } catch {
        // Fall back to legacy long-lived token
        return verifyToken(token);
      }
    })();

    // Fetch fresh user from DB to ensure they still exist
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, name: true, email: true, role: true },
    });

    if (!user) {
      return errorResponse(res, 'User not found', 401);
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError') {
      return errorResponse(res, 'Invalid token', 401);
    }
    if (err.name === 'TokenExpiredError') {
      return errorResponse(res, 'Token expired', 401);
    }
    return errorResponse(res, 'Authentication failed', 500);
  }
};

module.exports = { authenticateToken };
