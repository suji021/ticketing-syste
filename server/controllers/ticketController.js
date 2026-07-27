const db = require('../config/db');

const CATEGORY_PRIORITY_MAP = {
  'امتحانات': 'بسیار بالا',
  'برنامه و زمانبندی تحصیلی': 'بالا',
  'امور تحصیلی': 'متوسط',
  'سایر': 'متوسط',
  'شکایات و پیشنهادات': 'پایین'
};

const VALID_STATUSES = ['جدید', 'در حال بررسی', 'پاسخ داده شده', 'حل شده', 'بسته شده'];

function generateTrackingCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `TCK-${result}`;
}

async function createTicket(req, res) {
  try {
    const { title, description, category } = req.body;

    if (!title || typeof title !== 'string' || title.trim() === '') {
      return res.status(400).json({
        error: 'ورودی نامعتبر',
        message: 'عنوان تیکت الزامی است'
      });
    }

    if (title.trim().length > 255) {
      return res.status(400).json({
        error: 'ورودی نامعتبر',
        message: 'عنوان تیکت نباید بیشتر از ۲۵۵ کاراکتر باشد'
      });
    }

    if (!description || typeof description !== 'string' || description.trim() === '') {
      return res.status(400).json({
        error: 'ورودی نامعتبر',
        message: 'توضیحات تیکت الزامی است'
      });
    }

    if (!category || typeof category !== 'string' || category.trim() === '') {
      return res.status(400).json({
        error: 'ورودی نامعتبر',
        message: 'دسته‌بندی تیکت الزامی است'
      });
    }

    const trimmedCategory = category.trim();
    const priority = CATEGORY_PRIORITY_MAP[trimmedCategory];

    if (!priority) {
      return res.status(400).json({
        error: 'دسته‌بندی نامعتبر',
        message: 'دسته‌بندی انتخاب شده معتبر نیست'
      });
    }

    let trackingCode = generateTrackingCode();
    let isUnique = false;
    while (!isUnique) {
      const existing = await db('tickets').where({ tracking_code: trackingCode }).first();
      if (!existing) {
        isUnique = true;
      } else {
        trackingCode = generateTrackingCode();
      }
    }

    const attachmentUrl = req.file ? `/uploads/${req.file.filename}` : null;

    const [ticketId] = await db('tickets').insert({
      tracking_code: trackingCode,
      title: title.trim(),
      description: description.trim(),
      category: trimmedCategory,
      priority: priority,
      status: 'جدید',
      attachment_url: attachmentUrl,
      student_id: req.user.id,
      created_at: db.fn.now(),
      updated_at: db.fn.now()
    });

    const ticket = await db('tickets').where({ id: ticketId }).first();

    // Create notification for specialists and supervisors
    const staff = await db('users').whereIn('role', ['SPECIALIST', 'SUPERVISOR']).select('id');
    for (const user of staff) {
      await db('notifications').insert({
        user_id: user.id,
        ticket_id: ticket.id,
        title: 'تیکت جدید',
        message: `تیکت جدیدی با کد پیگیری ${ticket.tracking_code} ایجاد شد.`,
        is_read: false,
        created_at: db.fn.now()
      });
    }

    return res.status(201).json(ticket);
  } catch (error) {
    console.error('[Create Ticket Error]', error);
    return res.status(500).json({
      error: 'خطای سرور',
      message: 'خطایی در ثبت تیکت رخ داد'
    });
  }
}

async function getTickets(req, res) {
  try {
    const { category, status, assigned_specialist_id, search } = req.query;
    let query = db('tickets')
      .leftJoin('users as student', 'tickets.student_id', 'student.id')
      .leftJoin('users as specialist', 'tickets.assigned_specialist_id', 'specialist.id')
      .select(
        'tickets.*',
        'student.name as student_name',
        'student.user_code as student_user_code',
        'specialist.name as specialist_name',
        'specialist.user_code as specialist_user_code'
      );

    // Role-based scoping
    if (req.user.role === 'STUDENT') {
      query = query.where({ 'tickets.student_id': req.user.id });
    } else if (req.user.role === 'SPECIALIST') {
      query = query.where((builder) => {
        builder.where('tickets.assigned_specialist_id', req.user.id)
               .orWhereNull('tickets.assigned_specialist_id');
      });
    }
    // SUPERVISOR & ADMIN see all tickets

    // Optional query filters
    if (category) {
      query = query.where({ 'tickets.category': category.trim() });
    }
    if (status) {
      query = query.where({ 'tickets.status': status.trim() });
    }
    if (assigned_specialist_id) {
      query = query.where({ 'tickets.assigned_specialist_id': Number(assigned_specialist_id) });
    }
    if (search) {
      const searchTerm = `%${search.trim()}%`;
      query = query.where((builder) => {
        builder.where('tickets.title', 'like', searchTerm)
               .orWhere('tickets.description', 'like', searchTerm)
               .orWhere('tickets.tracking_code', 'like', searchTerm)
               .orWhere('student.name', 'like', searchTerm);
      });
    }

    query = query.orderBy('tickets.created_at', 'desc');

    const tickets = await query;
    return res.status(200).json(tickets);
  } catch (error) {
    console.error('[Get Tickets Error]', error);
    return res.status(500).json({
      error: 'خطای سرور',
      message: 'خطایی در دریافت لیست تیکت‌ها رخ داد'
    });
  }
}

async function getTicketById(req, res) {
  try {
    const ticketId = req.params.id;
    const ticket = await db('tickets')
      .leftJoin('users as student', 'tickets.student_id', 'student.id')
      .leftJoin('users as specialist', 'tickets.assigned_specialist_id', 'specialist.id')
      .where({ 'tickets.id': ticketId })
      .select(
        'tickets.*',
        'student.name as student_name',
        'student.user_code as student_user_code',
        'specialist.name as specialist_name',
        'specialist.user_code as specialist_user_code'
      )
      .first();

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
        message: 'شما مجاز به مشاهده این تیکت نیستید'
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

    ticket.messages = messages;

    return res.status(200).json(ticket);
  } catch (error) {
    console.error('[Get Ticket By ID Error]', error);
    return res.status(500).json({
      error: 'خطای سرور',
      message: 'خطایی در دریافت جزئیات تیکت رخ داد'
    });
  }
}

async function updateTicketStatus(req, res) {
  try {
    const ticketId = req.params.id;
    const { status } = req.body;

    if (!status || !VALID_STATUSES.includes(status.trim())) {
      return res.status(400).json({
        error: 'وضعیت نامعتبر',
        message: 'وضعیت انتخاب شده معتبر نیست'
      });
    }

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
        message: 'شما مجاز به تغییر وضعیت این تیکت نیستید'
      });
    }

    const newStatus = status.trim();

    // Check prerequisite: cannot change directly from 'جدید' to 'حل شده'
    if (newStatus === 'حل شده' && ticket.status === 'جدید') {
      return res.status(400).json({
        error: 'عملیات غیرمجاز',
        message: 'پیش‌نیاز تغییر وضعیت به "حل شده" این است که تیکت ابتدا شروع بررسی شده باشد.'
      });
    }

    await db('tickets').where({ id: ticketId }).update({
      status: newStatus,
      updated_at: db.fn.now()
    });

    const updatedTicket = await db('tickets').where({ id: ticketId }).first();

    // Trigger notification
    const targetUserId = (req.user.id === ticket.student_id)
      ? (ticket.assigned_specialist_id || null)
      : ticket.student_id;

    if (targetUserId) {
      await db('notifications').insert({
        user_id: targetUserId,
        ticket_id: ticket.id,
        title: 'تغییر وضعیت تیکت',
        message: `وضعیت تیکت ${ticket.tracking_code} به "${newStatus}" تغییر یافت.`,
        is_read: false,
        created_at: db.fn.now()
      });
    }

    return res.status(200).json(updatedTicket);
  } catch (error) {
    console.error('[Update Status Error]', error);
    return res.status(500).json({
      error: 'خطای سرور',
      message: 'خطایی در بروزرسانی وضعیت تیکت رخ داد'
    });
  }
}

async function reassignTicket(req, res) {
  try {
    const ticketId = req.params.id;
    const specialistId = req.body.specialist_id || req.body.assigned_specialist_id;

    if (!specialistId) {
      return res.status(400).json({
        error: 'ورودی نامعتبر',
        message: 'شناسه کارشناس الزامی است'
      });
    }

    const targetUser = await db('users').where({ id: Number(specialistId) }).first();
    if (!targetUser) {
      return res.status(400).json({
        error: 'کارشناس یافت نشد',
        message: 'کارشناس مورد نظر موجود نیست'
      });
    }

    const ticket = await db('tickets').where({ id: ticketId }).first();
    if (!ticket) {
      return res.status(404).json({
        error: 'تیکت یافت نشد',
        message: 'تیکتی با این شناسه موجود نیست'
      });
    }

    await db('tickets').where({ id: ticketId }).update({
      assigned_specialist_id: Number(specialistId),
      updated_at: db.fn.now()
    });

    const updatedTicket = await db('tickets').where({ id: ticketId }).first();

    // Create notification for new specialist
    await db('notifications').insert({
      user_id: Number(specialistId),
      ticket_id: ticket.id,
      title: 'ارجاع تیکت',
      message: `تیکت ${ticket.tracking_code} به شما ارجاع داده شد.`,
      is_read: false,
      created_at: db.fn.now()
    });

    return res.status(200).json(updatedTicket);
  } catch (error) {
    console.error('[Reassign Ticket Error]', error);
    return res.status(500).json({
      error: 'خطای سرور',
      message: 'خطایی در ارجاع تیکت رخ داد'
    });
  }
}

module.exports = {
  createTicket,
  getTickets,
  getTicketById,
  updateTicketStatus,
  reassignTicket
};
