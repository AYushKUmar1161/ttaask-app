const { PrismaClient } = require('@prisma/client');
const { successResponse, errorResponse } = require('../utils/errors');

const prisma = new PrismaClient();

const userSelect = { id: true, name: true, email: true };

/**
 * GET /api/tasks/project/:projectId
 * List tasks with optional filters: ?status=&priority=&assigneeId=&overdue=true
 */
const listTasks = async (req, res) => {
  try {
    const { projectId } = req.params;
    const { status, priority, assigneeId, overdue } = req.query;

    const where = { projectId };

    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (assigneeId) where.assigneeId = assigneeId;
    if (overdue === 'true') {
      where.dueDate = { lt: new Date() };
      where.status = { not: 'DONE' };
    }

    const tasks = await prisma.task.findMany({
      where,
      include: {
        assignee: { select: userSelect },
        createdBy: { select: userSelect },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return successResponse(res, { tasks });
  } catch (err) {
    console.error('listTasks error:', err);
    return errorResponse(res, 'Failed to fetch tasks', 500);
  }
};

/**
 * POST /api/tasks/project/:projectId
 */
const createTask = async (req, res) => {
  try {
    const { projectId } = req.params;
    const { title, description, status, priority, assigneeId, dueDate } = req.body;

    // If assigneeId provided, verify they are a project member
    if (assigneeId) {
      const membership = await prisma.projectMember.findUnique({
        where: { projectId_userId: { projectId, userId: assigneeId } },
      });
      if (!membership) {
        return errorResponse(res, 'Assignee must be a project member', 400);
      }
    }

    const task = await prisma.task.create({
      data: {
        title,
        description,
        status: status || 'TODO',
        priority: priority || 'MEDIUM',
        projectId,
        assigneeId: assigneeId || null,
        createdById: req.user.id,
        dueDate: dueDate ? new Date(dueDate) : null,
      },
      include: {
        assignee: { select: userSelect },
        createdBy: { select: userSelect },
      },
    });

    await prisma.activity.create({
      data: {
        type: 'CREATED',
        description: 'created this task',
        taskId: task.id,
        userId: req.user.id,
      },
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`project_${projectId}`).emit('task:updated', { taskId: task.id });
    }

    return successResponse(res, { task }, 201, 'Task created');
  } catch (err) {
    console.error('createTask error:', err);
    return errorResponse(res, 'Failed to create task', 500);
  }
};

/**
 * GET /api/tasks/:id
 */
const getTask = async (req, res) => {
  try {
    const task = await prisma.task.findUnique({
      where: { id: req.params.id },
      include: {
        assignee: { select: userSelect },
        createdBy: { select: userSelect },
        project: { select: { id: true, name: true } },
      },
    });

    if (!task) return errorResponse(res, 'Task not found', 404);

    // Verify the caller is a member of the project
    const membership = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId: task.projectId, userId: req.user.id } },
    });
    if (!membership) return errorResponse(res, 'Access denied', 403);

    return successResponse(res, { task });
  } catch (err) {
    console.error('getTask error:', err);
    return errorResponse(res, 'Failed to fetch task', 500);
  }
};

/**
 * PATCH /api/tasks/:id
 * Only assignee or project ADMIN can edit
 */
const updateTask = async (req, res) => {
  try {
    const task = await prisma.task.findUnique({ where: { id: req.params.id } });
    if (!task) return errorResponse(res, 'Task not found', 404);

    // Check membership
    const membership = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId: task.projectId, userId: req.user.id } },
    });
    if (!membership) return errorResponse(res, 'Access denied', 403);

    // Only assignee or ADMIN can edit
    const isAssignee = task.assigneeId === req.user.id;
    const isAdmin = membership.role === 'ADMIN';
    if (!isAssignee && !isAdmin) {
      return errorResponse(res, 'Only the assignee or project admin can edit this task', 403);
    }

    const { title, description, status, priority, assigneeId, dueDate } = req.body;

    // Validate new assignee is a member
    if (assigneeId && assigneeId !== task.assigneeId) {
      const assigneeMembership = await prisma.projectMember.findUnique({
        where: { projectId_userId: { projectId: task.projectId, userId: assigneeId } },
      });
      if (!assigneeMembership) {
        return errorResponse(res, 'Assignee must be a project member', 400);
      }
    }

    const updated = await prisma.task.update({
      where: { id: req.params.id },
      data: {
        ...(title && { title }),
        ...(description !== undefined && { description }),
        ...(status && { status }),
        ...(priority && { priority }),
        ...(assigneeId !== undefined && { assigneeId: assigneeId || null }),
        ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
      },
      include: {
        assignee: { select: userSelect },
        createdBy: { select: userSelect },
      },
    });

    // Log activities
    if (status && status !== task.status) {
      await prisma.activity.create({
        data: { type: 'STATUS_CHANGED', description: `changed status to ${status.replace('_', ' ')}`, taskId: task.id, userId: req.user.id }
      });
    }
    if (priority && priority !== task.priority) {
      await prisma.activity.create({
        data: { type: 'PRIORITY_CHANGED', description: `changed priority to ${priority}`, taskId: task.id, userId: req.user.id }
      });
    }
    if (assigneeId !== undefined && assigneeId !== task.assigneeId) {
      const desc = assigneeId ? 'updated the assignee' : 'removed the assignee';
      await prisma.activity.create({
        data: { type: 'ASSIGNEE_CHANGED', description: desc, taskId: task.id, userId: req.user.id }
      });
    }

    const io = req.app.get('io');
    if (io) {
      io.to(`project_${task.projectId}`).emit('task:updated', { taskId: task.id });
    }

    return successResponse(res, { task: updated }, 200, 'Task updated');
  } catch (err) {
    console.error('updateTask error:', err);
    return errorResponse(res, 'Failed to update task', 500);
  }
};

/**
 * DELETE /api/tasks/:id (project ADMIN only)
 */
const deleteTask = async (req, res) => {
  try {
    const task = await prisma.task.findUnique({ where: { id: req.params.id } });
    if (!task) return errorResponse(res, 'Task not found', 404);

    // Verify ADMIN
    const membership = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId: task.projectId, userId: req.user.id } },
    });
    if (!membership || membership.role !== 'ADMIN') {
      return errorResponse(res, 'Only project admins can delete tasks', 403);
    }

    await prisma.task.delete({ where: { id: req.params.id } });
    
    const io = req.app.get('io');
    if (io) {
      io.to(`project_${task.projectId}`).emit('task:deleted', { taskId: task.id });
    }

    return successResponse(res, null, 200, 'Task deleted');
  } catch (err) {
    console.error('deleteTask error:', err);
    return errorResponse(res, 'Failed to delete task', 500);
  }
};

module.exports = { listTasks, createTask, getTask, updateTask, deleteTask };
