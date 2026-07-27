const db = require('../config/db');

async function addMessage(req, res) {
  try {
    const ticketId = req.params.id;
    const { content } = req.body;
    const attachmentUrl = req.file ? `/uploads/${req.file.filename}` : null;

    const trimmedContent = (content && typeof content === 'string') ? content.trim() : '';

    if (!trimmedContent && !attachmentUrl) {
      return res.status(400).json({
        error: 'ورودی نامعتبر',
        message: 'متن پیام یا فایل پیوست الزامی است'
      });
    }

    const ticket = await db('tickets').where({ id: ticketId }).first();
    if (!ticket) {
      return res.status(404).json({
        error: 'تیکت یافت نشد',
        message: 'تیکتی با این شناسه موجود نیست'
      });
    }

    // Role-based access check
    if (req.user.role === 'STUDENT' && ticket.student_id !== req.user.id) {
      return res.status(403).json({
        error: 'عدم دسترسی',
        message: 'شما مجاز به ارسال پیام در این تیکت نیستید'
      });
    }

    // Check if ticket is closed
    if (ticket.status === 'بسته شده') {
      return res.status(400).json({
        error: 'تیکت بسته شده',
        message: 'امکان ارسال پیام در تیکت بسته شده وجود ندارد'
      });
    }

    const [messageId] = await db('messages').insert({
      ticket_id: ticket.id,
      sender_id: req.user.id,
      content: trimmedContent || 'تصویر پیوست شد',
      attachment_url: attachmentUrl,
      created_at: db.fn.now()
    });

    const newMessage = await db('messages').where({ id: messageId }).first();

    // Auto-update ticket status if specialist/staff replies
    if (['SPECIALIST', 'SUPERVISOR', 'ADMIN'].includes(req.user.role)) {
      if (ticket.status === 'جدید' || ticket.status === 'در حال بررسی') {
        await db('tickets').where({ id: ticket.id }).update({
          status: 'پاسخ داده شده',
          assigned_specialist_id: ticket.assigned_specialist_id || req.user.id,
          updated_at: db.fn.now()
        });
      }
    } else if (req.user.role === 'STUDENT') {
      // If student replies after specialist answer, status moves back to 'در حال بررسی'
      if (ticket.status === 'پاسخ داده شده') {
        await db('tickets').where({ id: ticket.id }).update({
          status: 'در حال بررسی',
          updated_at: db.fn.now()
        });
      }
    }

    // Create notification
    if (['SPECIALIST', 'SUPERVISOR', 'ADMIN'].includes(req.user.role)) {
      await db('notifications').insert({
        user_id: ticket.student_id,
        ticket_id: ticket.id,
        title: 'پاسخ جدید برای تیکت',
        message: `پاسخ جدیدی برای تیکت ${ticket.tracking_code} ارسال شد.`,
        is_read: false,
        created_at: db.fn.now()
      });
    } else {
      const recipientId = ticket.assigned_specialist_id;
      if (recipientId) {
        await db('notifications').insert({
          user_id: recipientId,
          ticket_id: ticket.id,
          title: 'پیام جدید برای تیکت',
          message: `پیام جدیدی در تیکت ${ticket.tracking_code} ثبت شد.`,
          is_read: false,
          created_at: db.fn.now()
        });
      } else {
        const specialists = await db('users').whereIn('role', ['SPECIALIST', 'SUPERVISOR']).select('id');
        for (const spec of specialists) {
          await db('notifications').insert({
            user_id: spec.id,
            ticket_id: ticket.id,
            title: 'پیام جدید برای تیکت',
            message: `پیام جدیدی در تیکت ${ticket.tracking_code} ثبت شد.`,
            is_read: false,
            created_at: db.fn.now()
          });
        }
      }
    }

    return res.status(201).json(newMessage);
  } catch (error) {
    console.error('[Add Message Error]', error);
    return res.status(500).json({
      error: 'خطای سرور',
      message: 'خطایی در ثبت پیام رخ داد'
    });
  }
}

async function getMessages(req, res) {
  try {
    const ticketId = req.params.id;
    const ticket = await db('tickets').where({ id: ticketId }).first();

    if (!ticket) {
      return res.status(404).json({
        error: 'تیکت یافت نشد',
        message: 'تیکتی با این شناسه موجود نیست'
      });
    }

    if (req.user.role === 'STUDENT' && ticket.student_id !== req.user.id) {
      return res.status(403).json({
        error: 'عدم دسترسی',
        message: 'شما مجاز به مشاهده پیام‌های این تیکت نیستید'
      });
    }

    const messages = await db('messages')
      .join('users', 'messages.sender_id', 'users.id')
      .where({ ticket_id: ticketId })
      .select(
        'messages.id',
        'messages.ticket_id',
        'messages.sender_id',
        'users.name as sender_name',
        'users.role as sender_role',
        'messages.content',
        'messages.attachment_url',
        'messages.created_at'
      )
      .orderBy('messages.created_at', 'asc');

    return res.status(200).json(messages);
  } catch (error) {
    console.error('[Get Messages Error]', error);
    return res.status(500).json({
      error: 'خطای سرور',
      message: 'خطایی در دریافت تاریخچه پیام‌ها رخ داد'
    });
  }
}

function disallowMessageModification(req, res) {
  return res.status(405).json({
    error: 'عملیات غیرمجاز',
    message: 'حذف یا ویرایش پیام‌ها در تاریخچه حسابرسی مجاز نیست'
  });
}

module.exports = {
  addMessage,
  getMessages,
  disallowMessageModification
};
