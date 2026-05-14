const { Router } = require('express');
const { body } = require('express-validator');
const {
  listProjects,
  createProject,
  getProject,
  updateProject,
  deleteProject,
  addMember,
  removeMember,
} = require('../controllers/projects.controller');
const { authenticateToken } = require('../middleware/auth');
const { requireProjectRole } = require('../middleware/projectRole');
const { validate } = require('../middleware/validate');

const router = Router();

// All routes require authentication
router.use(authenticateToken);

// GET /api/projects
router.get('/', listProjects);

// POST /api/projects
router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Project name is required'),
    body('description').optional().isString(),
  ],
  validate,
  createProject
);

// GET /api/projects/:id
router.get('/:id', requireProjectRole('MEMBER'), getProject);

// PATCH /api/projects/:id
router.patch(
  '/:id',
  requireProjectRole('ADMIN'),
  [
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
    body('description').optional().isString(),
  ],
  validate,
  updateProject
);

// DELETE /api/projects/:id
router.delete('/:id', requireProjectRole('ADMIN'), deleteProject);

// POST /api/projects/:id/members
router.post(
  '/:id/members',
  requireProjectRole('ADMIN'),
  [
    body('userId').notEmpty().withMessage('userId is required'),
    body('role').optional().isIn(['ADMIN', 'MEMBER']).withMessage('Role must be ADMIN or MEMBER'),
  ],
  validate,
  addMember
);

// DELETE /api/projects/:id/members/:userId
router.delete('/:id/members/:userId', requireProjectRole('ADMIN'), removeMember);

module.exports = router;
