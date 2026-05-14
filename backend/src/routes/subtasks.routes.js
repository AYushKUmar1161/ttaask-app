const express = require('express');
const router = express.Router({ mergeParams: true });
const subtasksController = require('../controllers/subtasks.controller');
const { authenticateToken } = require('../middleware/auth');

router.use(authenticateToken);

// /api/tasks/:taskId/subtasks
router.get('/', subtasksController.getSubtasks);
router.post('/', subtasksController.createSubtask);
router.patch('/:subtaskId', subtasksController.updateSubtask);
router.delete('/:subtaskId', subtasksController.deleteSubtask);

module.exports = router;
