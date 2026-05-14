const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { successResponse, AppError } = require('../utils/errors');
const { body, validationResult } = require('express-validator');
const { validate } = require('../middleware/validate');

/**
 * @route GET /api/tasks/:taskId/comments
 * @desc Get all comments and activity logs for a task
 * @access Private
 */
const getTaskCommentsAndActivity = async (req, res, next) => {
  try {
    const { taskId } = req.params;

    // Make sure user has access to this task's project
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: { project: true },
    });

    if (!task) {
      throw new AppError('Task not found', 404);
    }

    const membership = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId: task.projectId,
          userId: req.user.id,
        },
      },
    });

    if (!membership) {
      throw new AppError('Access denied to this project', 403);
    }

    // Fetch comments
    const comments = await prisma.comment.findMany({
      where: { taskId },
      include: {
        author: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    // Fetch activities
    const activities = await prisma.activity.findMany({
      where: { taskId },
      include: {
        user: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    // Combine and sort
    const combined = [
      ...comments.map(c => ({ ...c, itemType: 'COMMENT' })),
      ...activities.map(a => ({ ...a, itemType: 'ACTIVITY' })),
    ].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

    return successResponse(res, { items: combined }, 200, 'Activity fetched');
  } catch (error) {
    next(error);
  }
};

/**
 * @route POST /api/tasks/:taskId/comments
 * @desc Add a comment to a task
 * @access Private
 */
const addComment = [
  body('content').trim().notEmpty().withMessage('Comment cannot be empty'),
  validate,
  async (req, res, next) => {
    try {
      const { taskId } = req.params;
      const { content } = req.body;

      // Check access
      const task = await prisma.task.findUnique({
        where: { id: taskId },
      });

      if (!task) {
        throw new AppError('Task not found', 404);
      }

      const membership = await prisma.projectMember.findUnique({
        where: {
          projectId_userId: {
            projectId: task.projectId,
            userId: req.user.id,
          },
        },
      });

      if (!membership) {
        throw new AppError('Access denied', 403);
      }

      // Create comment
      const comment = await prisma.comment.create({
        data: {
          content,
          taskId,
          authorId: req.user.id,
        },
        include: {
          author: {
            select: { id: true, name: true, email: true },
          },
        },
      });

      // Also log activity for the comment
      await prisma.activity.create({
        data: {
          type: 'COMMENT_ADDED',
          description: 'added a comment',
          taskId,
          userId: req.user.id,
        },
      });

      const io = req.app.get('io');
      if (io) {
        io.to(`project_${task.projectId}`).emit('task:updated', { taskId: task.id });
      }

      return successResponse(res, { comment }, 201, 'Comment added');
    } catch (error) {
      next(error);
    }
  },
];

module.exports = {
  getTaskCommentsAndActivity,
  addComment,
};
