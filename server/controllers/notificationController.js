const db = require('../config/db');

async function getNotifications(req, res) {
  try {
    const notifications = await db('notifications')
      .where({ user_id: req.user.id })
      .orderBy('created_at', 'desc');

    return res.status(200).json(notifications);
  } catch (error) {
    console.error('[Get Notifications Error]', error);
    return res.status(500).json({
      error: 'خطای سرور',
      message: 'خطایی در دریافت اعلان‌ها رخ داد'
    });
  }
}

async function markNotificationAsRead(req, res) {
  try {
    const notificationId = req.params.id;
    const notification = await db('notifications').where({ id: notificationId }).first();

    if (!notification) {
      return res.status(404).json({
        error: 'اعلان یافت نشد',
        message: 'اعلانی با این شناسه موجود نیست'
      });
    }

    if (notification.user_id !== req.user.id) {
      return res.status(403).json({
        error: 'عدم دسترسی',
        message: 'شما مجاز به تغییر این اعلان نیستید'
      });
    }

    if (!notification.is_read) {
      await db('notifications').where({ id: notificationId }).update({
        is_read: true
      });
    }

    const updated = await db('notifications').where({ id: notificationId }).first();
    return res.status(200).json(updated);
  } catch (error) {
    console.error('[Mark Notification Read Error]', error);
    return res.status(500).json({
      error: 'خطای سرور',
      message: 'خطایی در بروزرسانی اعلان رخ داد'
    });
  }
}

async function markAllNotificationsAsRead(req, res) {
  try {
    await db('notifications').where({ user_id: req.user.id }).update({
      is_read: true
    });

    return res.status(200).json({
      message: 'تمام اعلان‌ها به عنوان خوانده شده علامت‌گذاری شدند'
    });
  } catch (error) {
    console.error('[Mark All Read Error]', error);
    return res.status(500).json({
      error: 'خطای سرور',
      message: 'خطایی در بروزرسانی اعلان‌ها رخ داد'
    });
  }
}

function streamNotifications(req, res) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders && res.flushHeaders();

  const initData = {
    event: 'connected',
    user_id: req.user.id,
    timestamp: new Date().toISOString()
  };
  res.write(`data: ${JSON.stringify(initData)}\n\n`);

  const intervalId = setInterval(async () => {
    try {
      const unreadCount = await db('notifications')
        .where({ user_id: req.user.id, is_read: false })
        .count('id as count')
        .first();

      res.write(`data: ${JSON.stringify({ unread_count: unreadCount ? unreadCount.count : 0 })}\n\n`);
    } catch {
      // ignore
    }
  }, 5000);

  req.on('close', () => {
    clearInterval(intervalId);
    res.end();
  });
}

module.exports = {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  streamNotifications
};
