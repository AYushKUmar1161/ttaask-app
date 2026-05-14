const express = require('express');
const router = express.Router({ mergeParams: true });
const { authenticateToken } = require('../middleware/auth');
const { getTaskCommentsAndActivity, addComment } = require('../controllers/comments.controller');

router.use(authenticateToken);

router.get('/', getTaskCommentsAndActivity);
router.post('/', addComment);

module.exports = router;
