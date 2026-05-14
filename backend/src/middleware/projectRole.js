const { PrismaClient } = require('@prisma/client');
const { errorResponse } = require('../utils/errors');

const prisma = new PrismaClient();

/**
 * Middleware factory: Require a minimum project role.
 * Reads projectId from req.params.id or req.params.projectId
 * 
 * Usage:
 *   router.patch('/:id', authenticateToken, requireProjectRole('ADMIN'), updateProject)
 */
const requireProjectRole = (requiredRole) => {
  return async (req, res, next) => {
    try {
      const projectId = req.params.id || req.params.projectId;
      const userId = req.user.id;

      if (!projectId) {
        return errorResponse(res, 'Project ID is required', 400);
      }

      const member = await prisma.projectMember.findUnique({
        where: {
          projectId_userId: { projectId, userId },
        },
      });

      if (!member) {
        return errorResponse(res, 'You are not a member of this project', 403);
      }

      // Role hierarchy: ADMIN > MEMBER
      if (requiredRole === 'ADMIN' && member.role !== 'ADMIN') {
        return errorResponse(res, 'Project admin access required', 403);
      }

      req.projectMember = member;
      next();
    } catch (err) {
      return errorResponse(res, 'Authorization check failed', 500);
    }
  };
};

module.exports = { requireProjectRole };
