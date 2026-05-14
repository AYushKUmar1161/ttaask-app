const { Router } = require('express');
const { getDashboard } = require('../controllers/dashboard.controller');
const { authenticateToken } = require('../middleware/auth');

const router = Router();

// GET /api/dashboard
router.get('/', authenticateToken, getDashboard);

module.exports = router;
