const { Router } = require('express');
const { body } = require('express-validator');
const {
  listTasks,
  createTask,
  getTask,
  updateTask,
  deleteTask,
} = require('../controllers/tasks.controller');
const { authenticateToken } = require('../middleware/auth');
const { requireProjectRole } = require('../middleware/projectRole');
const { validate } = require('../middleware/validate');

const router = Router();

// All routes require authentication
router.use(authenticateToken);

// GET /api/tasks/project/:projectId
router.get(
  '/project/:projectId',
  requireProjectRole('MEMBER'),
  listTasks
);

// POST /api/tasks/project/:projectId
router.post(
  '/project/:projectId',
  requireProjectRole('MEMBER'),
  [
    body('title').trim().notEmpty().withMessage('Task title is required'),
    body('description').optional().isString(),
    body('status')
      .optional()
      .isIn(['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'])
      .withMessage('Invalid status'),
    body('priority')
      .optional()
      .isIn(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
      .withMessage('Invalid priority'),
    body('assigneeId').optional().isString(),
    body('dueDate').optional().isISO8601().toDate().withMessage('Invalid date format'),
  ],
  validate,
  createTask
);

// GET /api/tasks/:id
router.get('/:id', getTask);

// PATCH /api/tasks/:id
router.patch(
  '/:id',
  [
    body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
    body('description').optional().isString(),
    body('status')
      .optional()
      .isIn(['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'])
      .withMessage('Invalid status'),
    body('priority')
      .optional()
      .isIn(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
      .withMessage('Invalid priority'),
    body('assigneeId').optional(),
    body('dueDate').optional().isISO8601().toDate().withMessage('Invalid date format'),
  ],
  validate,
  updateTask
);

// DELETE /api/tasks/:id
router.delete('/:id', deleteTask);

module.exports = router;
