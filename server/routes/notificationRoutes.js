const express = require('express');
const router = express.Router();

const { authenticateToken } = require('../middleware/auth');
const {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  streamNotifications
} = require('../controllers/notificationController');

router.get('/stream', authenticateToken, streamNotifications);
router.get('/', authenticateToken, getNotifications);
router.put('/read-all', authenticateToken, markAllNotificationsAsRead);
router.put('/:id/read', authenticateToken, markNotificationAsRead);

module.exports = router;
