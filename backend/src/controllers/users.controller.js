const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { successResponse } = require('../utils/errors');

/**
 * @route GET /api/users/search
 * @desc Search users by email or name
 * @access Private
 */
const searchUsers = async (req, res, next) => {
  try {
    const { q } = req.query;

    if (!q || q.length < 2) {
      return successResponse(res, { users: [] });
    }

    const users = await prisma.user.findMany({
      where: {
        OR: [
          { email: { contains: q, mode: 'insensitive' } },
          { name: { contains: q, mode: 'insensitive' } },
        ],
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
      take: 10,
    });

    return successResponse(res, { users }, 200, 'Users found');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  searchUsers,
};
