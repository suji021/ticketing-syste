const express = require('express');
const router = express.Router();

const { authenticateToken, requireRole } = require('../middleware/auth');
const { getDashboard, exportCSV } = require('../controllers/analyticsController');

router.get('/dashboard', authenticateToken, requireRole(['SUPERVISOR', 'ADMIN']), getDashboard);
router.get('/export', authenticateToken, requireRole(['SUPERVISOR', 'ADMIN']), exportCSV);

module.exports = router;
