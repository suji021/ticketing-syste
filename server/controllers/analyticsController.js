const db = require('../config/db');

async function getDashboard(req, res) {
  try {
    // 1. Trends: Past 30 days daily creation vs resolution
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const tickets = await db('tickets').select('id', 'category', 'status', 'assigned_specialist_id', 'created_at', 'updated_at');

    const trendsMap = {};
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      trendsMap[dateStr] = { date: dateStr, created: 0, resolved: 0 };
    }

    for (const t of tickets) {
      if (t.created_at) {
        const createdDate = new Date(t.created_at).toISOString().split('T')[0];
        if (trendsMap[createdDate]) {
          trendsMap[createdDate].created += 1;
        }
      }
      if (['حل شده', 'بسته شده'].includes(t.status) && t.updated_at) {
        const updatedDate = new Date(t.updated_at).toISOString().split('T')[0];
        if (trendsMap[updatedDate]) {
          trendsMap[updatedDate].resolved += 1;
        }
      }
    }

    const trends = Object.values(trendsMap);

    // 2. Category Breakdown
    const defaultCategories = ['امتحانات', 'برنامه و زمانبندی تحصیلی', 'امور تحصیلی', 'سایر', 'شکایات و پیشنهادات'];
    const categoryBreakdown = {};
    defaultCategories.forEach(c => { categoryBreakdown[c] = 0; });

    for (const t of tickets) {
      if (t.category) {
        categoryBreakdown[t.category] = (categoryBreakdown[t.category] || 0) + 1;
      }
    }

    // 3. Status Breakdown
    const defaultStatuses = ['جدید', 'در حال بررسی', 'پاسخ داده شده', 'حل شده', 'بسته شده'];
    const statusBreakdown = {};
    defaultStatuses.forEach(s => { statusBreakdown[s] = 0; });

    for (const t of tickets) {
      if (t.status) {
        statusBreakdown[t.status] = (statusBreakdown[t.status] || 0) + 1;
      }
    }

    // 4. Specialist Metrics
    const specialists = await db('users').where({ role: 'SPECIALIST' }).select('id', 'name', 'user_code');
    const specialistMetrics = [];

    for (const spec of specialists) {
      const specTickets = tickets.filter(t => t.assigned_specialist_id === spec.id);
      const handledCount = specTickets.length;
      const resolvedCount = specTickets.filter(t => ['حل شده', 'بسته شده'].includes(t.status)).length;

      // Compute average response time in minutes for handled tickets
      let totalMinutes = 0;
      let countWithResponse = 0;

      for (const st of specTickets) {
        const firstReply = await db('messages')
          .where({ ticket_id: st.id, sender_id: spec.id })
          .orderBy('created_at', 'asc')
          .first();

        if (firstReply && st.created_at && firstReply.created_at) {
          const diffMs = new Date(firstReply.created_at) - new Date(st.created_at);
          if (diffMs > 0) {
            totalMinutes += Math.round(diffMs / (1000 * 60));
            countWithResponse += 1;
          }
        }
      }

      const avgResponseTime = countWithResponse > 0 ? Math.round(totalMinutes / countWithResponse) : 0;

      specialistMetrics.push({
        specialist_id: spec.id,
        name: spec.name,
        user_code: spec.user_code,
        handled_count: handledCount,
        resolved_count: resolvedCount,
        avg_response_time_minutes: avgResponseTime
      });
    }

    return res.status(200).json({
      trends,
      categoryBreakdown,
      statusBreakdown,
      specialistMetrics
    });
  } catch (error) {
    console.error('[Get Dashboard Error]', error);
    return res.status(500).json({
      error: 'خطای سرور',
      message: 'خطایی در دریافت آمار داشبورد رخ داد'
    });
  }
}

function escapeCsvField(field) {
  if (field === null || field === undefined) return '""';
  const str = String(field);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return `"${str}"`;
}

async function exportCSV(req, res) {
  try {
    const { format } = req.query;

    if (format && format !== 'csv') {
      return res.status(400).json({
        error: 'فرمت نامعتبر',
        message: 'فرمت درخواستی پشتیبانی نمی‌شود. تنها فرمت csv مجاز است.'
      });
    }

    const tickets = await db('tickets').orderBy('created_at', 'desc');

    const headers = ['شناسه', 'کد پیگیری', 'عنوان', 'دسته‌بندی', 'اولویت', 'وضعیت', 'شناسه دانشجو', 'شناسه کارشناس', 'تاریخ ایجاد', 'تاریخ بروزرسانی'];
    const rows = [headers.map(escapeCsvField).join(',')];

    for (const t of tickets) {
      const row = [
        t.id,
        t.tracking_code,
        t.title,
        t.category,
        t.priority,
        t.status,
        t.student_id,
        t.assigned_specialist_id || '',
        t.created_at,
        t.updated_at
      ];
      rows.push(row.map(escapeCsvField).join(','));
    }

    const csvContent = '\uFEFF' + rows.join('\r\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="tickets-export.csv"');
    return res.status(200).send(csvContent);
  } catch (error) {
    console.error('[Export CSV Error]', error);
    return res.status(500).json({
      error: 'خطای سرور',
      message: 'خطایی در تولید خروجی CSV رخ داد'
    });
  }
}

module.exports = {
  getDashboard,
  exportCSV
};
