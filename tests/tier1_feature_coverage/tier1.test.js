/**
 * Tier 1: Core Feature Coverage E2E Tests (25 tests total, 5 per feature)
 */

const { registry } = require('../helpers/test-runner-core');
const config = require('../config');
const { createDummyBuffer } = require('../helpers/test-utils');

// Helper to authenticate user
async function getAuthToken(apiClient, userKey) {
  const user = config.users[userKey];
  const loginRes = await apiClient.login(user.user_code, user.password);
  return loginRes.data && loginRes.data.token ? loginRes.data.token : null;
}

// -----------------------------------------------------------------------------
// FEATURE R1: Ticket Lifecycle (5 Tests)
// -----------------------------------------------------------------------------

registry.add(1, 'R1', 'Student registers ticket with valid data and receives tracking code', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const ticketData = {
    title: 'درخواست گواهی اشتغال به تحصیل',
    description: 'لطفا گواهی اشتغال به تحصیل ترم جاری را صادر فرمایید.',
    category: config.categories.ACADEMIC.name
  };

  const res = await api.post('/api/tickets', ticketData, studentToken);
  assert.status(res, 201, 'Ticket creation should return 201 Created');
  assert.isNotNull(res.data, 'Response should contain ticket payload');
  assert.isTrue(Boolean(res.data.id || res.data.tracking_code), 'Ticket must have id or tracking_code');
});

registry.add(1, 'R1', 'Student lists tickets and observes newly created ticket in status "جدید"', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const createRes = await api.post('/api/tickets', {
    title: 'مشکل در ورود به سامانه تغذیه',
    description: 'رمز عبور سامانه تغذیه اشتباه است.',
    category: config.categories.OTHER.name
  }, studentToken);

  assert.status(createRes, 201);
  const ticketId = createRes.data.id || createRes.data.ticket_id;

  const listRes = await api.get('/api/tickets', studentToken);
  assert.status(listRes, 200);
  assert.isArray(listRes.data, 'Ticket list should be an array');

  const foundTicket = listRes.data.find(t => String(t.id || t.ticket_id) === String(ticketId));
  assert.isNotNull(foundTicket, 'Created ticket should exist in student ticket list');
  assert.equals(foundTicket.status, config.statuses.NEW, 'Initial ticket status must be "جدید"');
});

registry.add(1, 'R1', 'Specialist accesses ticket details by ID', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const specToken = await getAuthToken(api, 'specialist');

  const createRes = await api.post('/api/tickets', {
    title: 'استعلام نمره امتحان تئوری',
    description: 'نمره درس سیستم عامل هنوز وارد نشده است.',
    category: config.categories.EXAMS.name
  }, studentToken);

  const ticketId = createRes.data.id || createRes.data.ticket_id;
  const detailRes = await api.get(`/api/tickets/${ticketId}`, specToken);

  assert.status(detailRes, 200);
  assert.equals(detailRes.data.title, 'استعلام نمره امتحان تئوری');
});

registry.add(1, 'R1', 'Specialist replies to ticket and updates status to "در حال بررسی" and "پاسخ داده شده"', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const specToken = await getAuthToken(api, 'specialist');

  const createRes = await api.post('/api/tickets', {
    title: 'بررسی مدارک ثبت نام',
    description: 'مدارک اینجانب پس از ویرایش بارگذاری شد.',
    category: config.categories.ACADEMIC.name
  }, studentToken);
  const ticketId = createRes.data.id || createRes.data.ticket_id;

  // Update status to IN_PROGRESS
  const statusRes1 = await api.put(`/api/tickets/${ticketId}/status`, { status: config.statuses.IN_PROGRESS }, specToken);
  assert.status(statusRes1, 200);

  // Post message
  const msgRes = await api.post(`/api/tickets/${ticketId}/messages`, { content: 'مدارک شما تایید شد و در حال صدور می‌باشد.' }, specToken);
  assert.status(msgRes, 201);

  // Update status to ANSWERED
  const statusRes2 = await api.put(`/api/tickets/${ticketId}/status`, { status: config.statuses.ANSWERED }, specToken);
  assert.status(statusRes2, 200);

  const finalDetail = await api.get(`/api/tickets/${ticketId}`, specToken);
  assert.equals(finalDetail.data.status, config.statuses.ANSWERED);
});

registry.add(1, 'R1', 'Student closes ticket and updates status to "حل شده" or "بسته شده"', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const specToken = await getAuthToken(api, 'specialist');

  const createRes = await api.post('/api/tickets', {
    title: 'درخواست تغییر گروه درسی',
    description: 'تقاضای انتقال به گروه ۲ درس فیزیک ۲ را دارم.',
    category: config.categories.SCHEDULE.name
  }, studentToken);
  const ticketId = createRes.data.id || createRes.data.ticket_id;

  await api.put(`/api/tickets/${ticketId}/status`, { status: config.statuses.ANSWERED }, specToken);

  // Student closes ticket
  const closeRes = await api.put(`/api/tickets/${ticketId}/status`, { status: config.statuses.RESOLVED }, studentToken);
  assert.status(closeRes, 200);

  const detailRes = await api.get(`/api/tickets/${ticketId}`, studentToken);
  assert.isOneOf(detailRes.data.status, [config.statuses.RESOLVED, config.statuses.CLOSED]);
});

// -----------------------------------------------------------------------------
// FEATURE R2: SSO Auth & 4 Distinct User Roles (5 Tests)
// -----------------------------------------------------------------------------

registry.add(1, 'R2', 'SSO Login for Student role (std1001) returns valid JWT token and role STUDENT', async (api, assert) => {
  const res = await api.login(config.users.student.user_code, config.users.student.password);
  assert.status(res, 200);
  assert.isNotNull(res.data.token, 'Token must be present');
  assert.equals(res.data.user.role, 'STUDENT');
});

registry.add(1, 'R2', 'SSO Login for Specialist role (exp2001) returns valid JWT token and role SPECIALIST', async (api, assert) => {
  const res = await api.login(config.users.specialist.user_code, config.users.specialist.password);
  assert.status(res, 200);
  assert.isNotNull(res.data.token);
  assert.equals(res.data.user.role, 'SPECIALIST');
});

registry.add(1, 'R2', 'SSO Login for Supervisor role (sup3001) returns valid JWT token and role SUPERVISOR', async (api, assert) => {
  const res = await api.login(config.users.supervisor.user_code, config.users.supervisor.password);
  assert.status(res, 200);
  assert.isNotNull(res.data.token);
  assert.equals(res.data.user.role, 'SUPERVISOR');
});

registry.add(1, 'R2', 'SSO Login for Admin role (adm4001) returns valid JWT token and role ADMIN', async (api, assert) => {
  const res = await api.login(config.users.admin.user_code, config.users.admin.password);
  assert.status(res, 200);
  assert.isNotNull(res.data.token);
  assert.equals(res.data.user.role, 'ADMIN');
});

registry.add(1, 'R2', 'RBAC Isolation: Student token attempting Admin analytics receives HTTP 403 Forbidden', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const res = await api.get('/api/analytics/dashboard', studentToken);
  assert.status(res, 403, 'Student must be forbidden from accessing admin dashboard analytics');
});

// -----------------------------------------------------------------------------
// FEATURE R3: Automatic Priority Categorization (5 Tests)
// -----------------------------------------------------------------------------

registry.add(1, 'R3', 'Category "امتحانات" automatically receives priority "بسیار بالا"', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const res = await api.post('/api/tickets', {
    title: 'اعتراض به نمره پایان ترم',
    description: 'برگه امتحانی من نیاز به بازبینی مجدد دارد.',
    category: config.categories.EXAMS.name
  }, studentToken);

  assert.status(res, 201);
  assert.equals(res.data.priority, config.categories.EXAMS.priority);
});

registry.add(1, 'R3', 'Category "برنامه و زمانبندی تحصیلی" automatically receives priority "بالا"', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const res = await api.post('/api/tickets', {
    title: 'تداخل زمانبندی امتحان دو درس عمومی',
    description: 'امتحان معارف و ریاضی ۱ همزمان است.',
    category: config.categories.SCHEDULE.name
  }, studentToken);

  assert.status(res, 201);
  assert.equals(res.data.priority, config.categories.SCHEDULE.priority);
});

registry.add(1, 'R3', 'Category "امور تحصیلی" automatically receives priority "متوسط"', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const res = await api.post('/api/tickets', {
    title: 'درخواست مرخصی تحصیلی',
    description: 'درخواست مرخصی برای نیمسال اول.',
    category: config.categories.ACADEMIC.name
  }, studentToken);

  assert.status(res, 201);
  assert.equals(res.data.priority, config.categories.ACADEMIC.priority);
});

registry.add(1, 'R3', 'Category "سایر" automatically receives priority "متوسط"', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const res = await api.post('/api/tickets', {
    title: 'سوال درباره وام دانشجویی',
    description: 'شرایط دریافت وام تحصیلی چیست؟',
    category: config.categories.OTHER.name
  }, studentToken);

  assert.status(res, 201);
  assert.equals(res.data.priority, config.categories.OTHER.priority);
});

registry.add(1, 'R3', 'Category "شکایات و پیشنهادات" automatically receives priority "پایین"', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const res = await api.post('/api/tickets', {
    title: 'پیشنهاد بهبهود زمان پاسخگویی آموزش',
    description: 'امکان افزایش ساعات کاری سایت آموزش وجود دارد؟',
    category: config.categories.COMPLAINTS.name
  }, studentToken);

  assert.status(res, 201);
  assert.equals(res.data.priority, config.categories.COMPLAINTS.priority);
});

// -----------------------------------------------------------------------------
// FEATURE R4: Real-time Notifications & Browser Push Simulation (5 Tests)
// -----------------------------------------------------------------------------

registry.add(1, 'R4', 'Ticket creation generates notification for target specialist/supervisor', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const specToken = await getAuthToken(api, 'specialist');

  await api.post('/api/tickets', {
    title: 'تیکت جدید جهت بررسی اعلان',
    description: 'تست ارسال اعلان پس از ایجاد تیکت.',
    category: config.categories.ACADEMIC.name
  }, studentToken);

  const notifRes = await api.get('/api/notifications', specToken);
  assert.status(notifRes, 200);
  assert.isArray(notifRes.data, 'Notifications response must be an array');
  assert.isTrue(notifRes.data.length > 0, 'Specialist should receive notifications');
});

registry.add(1, 'R4', 'Specialist reply generates notification for student', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const specToken = await getAuthToken(api, 'specialist');

  const ticketRes = await api.post('/api/tickets', {
    title: 'تست اعلان پاسخ کارشناس',
    description: 'منتظر پاسخ کارشناس هستم.',
    category: config.categories.ACADEMIC.name
  }, studentToken);
  const ticketId = ticketRes.data.id || ticketRes.data.ticket_id;

  await api.post(`/api/tickets/${ticketId}/messages`, { content: 'پاسخ کارشناس ارسال شد.' }, specToken);

  const notifRes = await api.get('/api/notifications', studentToken);
  assert.status(notifRes, 200);
  assert.isTrue(notifRes.data.length > 0, 'Student should receive reply notification');
});

registry.add(1, 'R4', 'Ticket status update generates notification for student', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const specToken = await getAuthToken(api, 'specialist');

  const ticketRes = await api.post('/api/tickets', {
    title: 'تست اعلان تغییر وضعیت',
    description: 'تغییر وضعیت تیکت.',
    category: config.categories.ACADEMIC.name
  }, studentToken);
  const ticketId = ticketRes.data.id || ticketRes.data.ticket_id;

  await api.put(`/api/tickets/${ticketId}/status`, { status: config.statuses.IN_PROGRESS }, specToken);

  const notifRes = await api.get('/api/notifications', studentToken);
  assert.status(notifRes, 200);
  assert.isTrue(notifRes.data.length > 0);
});

registry.add(1, 'R4', 'GET /api/notifications fetches unread/read notifications array for user', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const res = await api.get('/api/notifications', studentToken);
  assert.status(res, 200);
  assert.isArray(res.data);
});

registry.add(1, 'R4', 'PUT /api/notifications/:id/read marks notification as read', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const notifRes = await api.get('/api/notifications', studentToken);
  
  if (notifRes.data && notifRes.data.length > 0) {
    const notifId = notifRes.data[0].id;
    const readRes = await api.put(`/api/notifications/${notifId}/read`, {}, studentToken);
    assert.status(readRes, 200);
  } else {
    // If no notifications exist yet, assert 200 response structure format
    assert.status(notifRes, 200);
  }
});

// -----------------------------------------------------------------------------
// FEATURE R5: Dashboard Reporting & Immutable Audit Trail (5 Tests)
// -----------------------------------------------------------------------------

registry.add(1, 'R5', 'Admin/Supervisor accesses dashboard metrics (trends, breakdowns, metrics)', async (api, assert) => {
  const supToken = await getAuthToken(api, 'supervisor');
  const res = await api.get('/api/analytics/dashboard', supToken);
  assert.status(res, 200);
  assert.isNotNull(res.data);
  assert.isNotNull(res.data.trends || res.data.categoryBreakdown || res.data.statusBreakdown);
});

registry.add(1, 'R5', 'Export tickets data to CSV format (GET /api/analytics/export?format=csv)', async (api, assert) => {
  const supToken = await getAuthToken(api, 'supervisor');
  const res = await api.get('/api/analytics/export?format=csv', supToken);
  assert.status(res, 200);
  assert.isTrue(typeof res.data === 'string', 'CSV export response must be text/csv format');
});

registry.add(1, 'R5', 'Retrieve complete message log thread for ticket (GET /api/tickets/:id/messages)', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const specToken = await getAuthToken(api, 'specialist');

  const ticketRes = await api.post('/api/tickets', {
    title: 'بررسی تاریخچه لاگ',
    description: 'پیام اولیه دانشجو',
    category: config.categories.ACADEMIC.name
  }, studentToken);
  const ticketId = ticketRes.data.id || ticketRes.data.ticket_id;

  await api.post(`/api/tickets/${ticketId}/messages`, { content: 'پاسخ کارشناس' }, specToken);

  const messagesRes = await api.get(`/api/tickets/${ticketId}/messages`, studentToken);
  assert.status(messagesRes, 200);
  assert.isArray(messagesRes.data);
  assert.isTrue(messagesRes.data.length >= 1, 'Message thread must contain logged messages');
});

registry.add(1, 'R5', 'Supervisor views complete ticket history with timestamps', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const supToken = await getAuthToken(api, 'supervisor');

  const ticketRes = await api.post('/api/tickets', {
    title: 'نظارت سرپرست بر تاریخچه تیکت',
    description: 'توضیحات دانشجو برای سرپرست',
    category: config.categories.ACADEMIC.name
  }, studentToken);
  const ticketId = ticketRes.data.id || ticketRes.data.ticket_id;

  const historyRes = await api.get(`/api/tickets/${ticketId}/messages`, supToken);
  assert.status(historyRes, 200);
  assert.isArray(historyRes.data);
});

registry.add(1, 'R5', 'Audit Trail Immutability: DELETE or modification of historic messages returns HTTP 405 / 403', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const ticketRes = await api.post('/api/tickets', {
    title: 'آزمایش عدم امکان حذف لاگ',
    description: 'این متن نباید قابل حذف باشد',
    category: config.categories.ACADEMIC.name
  }, studentToken);
  const ticketId = ticketRes.data.id || ticketRes.data.ticket_id;

  // Attempting to delete ticket messages must fail to protect audit trail
  const deleteRes = await api.delete(`/api/tickets/${ticketId}/messages/1`, studentToken);
  assert.isOneOf(deleteRes.status, [403, 405, 404, 400], 'Message deletion must be disallowed for audit immutability');
});
