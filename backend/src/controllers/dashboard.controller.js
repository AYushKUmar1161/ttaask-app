const { PrismaClient } = require('@prisma/client');
const { successResponse, errorResponse } = require('../utils/errors');

const prisma = new PrismaClient();

/**
 * GET /api/dashboard
 * Returns aggregated stats for the authenticated user
 */
const getDashboard = async (req, res) => {
  try {
    const userId = req.user.id;
    const now = new Date();

    // Get all project IDs the user belongs to
    const memberships = await prisma.projectMember.findMany({
      where: { userId },
      select: { projectId: true },
    });
    const projectIds = memberships.map((m) => m.projectId);

    // Total projects
    const totalProjects = projectIds.length;

    // Tasks by status (across all user's projects)
    const taskStatusGroups = await prisma.task.groupBy({
      by: ['status'],
      where: { projectId: { in: projectIds } },
      _count: { status: true },
    });

    const tasksByStatus = {
      TODO: 0,
      IN_PROGRESS: 0,
      IN_REVIEW: 0,
      DONE: 0,
    };
    taskStatusGroups.forEach((g) => {
      tasksByStatus[g.status] = g._count.status;
    });

    // Overdue tasks (dueDate < now AND status != DONE)
    const overdueTasks = await prisma.task.findMany({
      where: {
        projectId: { in: projectIds },
        dueDate: { lt: now },
        status: { not: 'DONE' },
      },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        project: { select: { id: true, name: true } },
      },
      orderBy: { dueDate: 'asc' },
    });

    // Recent tasks (last 5 updated)
    const recentTasks = await prisma.task.findMany({
      where: { projectId: { in: projectIds } },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        project: { select: { id: true, name: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 5,
    });

    return successResponse(res, {
      totalProjects,
      tasksByStatus,
      overdueTasks,
      recentTasks,
    });
  } catch (err) {
    console.error('getDashboard error:', err);
    return errorResponse(res, 'Failed to fetch dashboard data', 500);
  }
};

module.exports = { getDashboard };
