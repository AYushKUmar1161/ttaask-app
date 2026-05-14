const { PrismaClient } = require('@prisma/client');
const { successResponse, errorResponse } = require('../utils/errors');

const prisma = new PrismaClient();

const getSubtasks = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const subtasks = await prisma.subtask.findMany({
      where: { taskId },
      orderBy: { createdAt: 'asc' },
    });
    return successResponse(res, { subtasks }, 200, 'Subtasks fetched');
  } catch (error) {
    next(error);
  }
};

const createSubtask = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const { title } = req.body;
    
    if (!title) return errorResponse(res, 'Title is required', 400);

    const subtask = await prisma.subtask.create({
      data: {
        title,
        taskId,
      },
    });

    // Notify clients about task update
    const task = await prisma.task.findUnique({ where: { id: taskId } });
    const io = req.app.get('io');
    if (io && task) {
      io.to(`project_${task.projectId}`).emit('task:updated', { taskId });
    }

    return successResponse(res, { subtask }, 201, 'Subtask created');
  } catch (error) {
    next(error);
  }
};

const updateSubtask = async (req, res, next) => {
  try {
    const { subtaskId } = req.params;
    const { title, isDone } = req.body;

    const subtask = await prisma.subtask.update({
      where: { id: subtaskId },
      data: {
        ...(title !== undefined && { title }),
        ...(isDone !== undefined && { isDone }),
      },
    });

    const task = await prisma.task.findUnique({ where: { id: subtask.taskId } });
    const io = req.app.get('io');
    if (io && task) {
      io.to(`project_${task.projectId}`).emit('task:updated', { taskId: task.id });
    }

    return successResponse(res, { subtask }, 200, 'Subtask updated');
  } catch (error) {
    next(error);
  }
};

const deleteSubtask = async (req, res, next) => {
  try {
    const { subtaskId } = req.params;
    
    const subtask = await prisma.subtask.delete({
      where: { id: subtaskId },
    });

    const task = await prisma.task.findUnique({ where: { id: subtask.taskId } });
    const io = req.app.get('io');
    if (io && task) {
      io.to(`project_${task.projectId}`).emit('task:updated', { taskId: task.id });
    }

    return successResponse(res, null, 200, 'Subtask deleted');
  } catch (error) {
    next(error);
  }
};

module.exports = { getSubtasks, createSubtask, updateSubtask, deleteSubtask };
