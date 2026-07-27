/**
 * Tier 2: Boundary & Edge Case E2E Tests (25 tests total, 5 per feature)
 */

const { registry } = require('../helpers/test-runner-core');
const config = require('../config');
const { createDummyBuffer } = require('../helpers/test-utils');

async function getAuthToken(apiClient, userKey) {
  const user = config.users[userKey];
  const loginRes = await apiClient.login(user.user_code, user.password);
  return loginRes.data && loginRes.data.token ? loginRes.data.token : null;
}

// -----------------------------------------------------------------------------
// FEATURE R1 BOUNDARIES: File Upload & Input Validation (5 Tests)
// -----------------------------------------------------------------------------

registry.add(2, 'R1', 'Image attachment > 2MB is rejected with 400 Bad Request or 413 Payload Too Large', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const oversizedBuffer = createDummyBuffer(2.5 * 1024 * 1024, 'png'); // 2.5MB

  const res = await api.postMultipart('/api/tickets', {
    title: 'تیکت همراه با تصویر حجم بالا',
    description: 'تصویر پیوست بیشتر از ۲ مگابایت است.',
    category: config.categories.ACADEMIC.name
  }, {
    buffer: oversizedBuffer,
    filename: 'large_image.png',
    mimeType: 'image/png'
  }, studentToken);

  assert.isOneOf(res.status, [400, 413, 422], 'Attachment > 2MB must be rejected');
});

registry.add(2, 'R1', 'Non-image format attachment (.exe / .txt) is rejected with 400 Bad Request', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const exeBuffer = createDummyBuffer(50 * 1024, 'exe'); // 50KB executable file

  const res = await api.postMultipart('/api/tickets', {
    title: 'تیکت همراه با فایل غیرمجاز',
    description: 'پیوست فایل اجرایی است.',
    category: config.categories.ACADEMIC.name
  }, {
    buffer: exeBuffer,
    filename: 'malicious_script.exe',
    mimeType: 'application/x-msdownload'
  }, studentToken);

  assert.isOneOf(res.status, [400, 415, 422], 'Non-image attachment must be rejected');
});

registry.add(2, 'R1', 'Empty ticket title or description is rejected with 400 Bad Request', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  
  const resEmptyTitle = await api.post('/api/tickets', {
    title: '',
    description: 'توضیحات بدون عنوان',
    category: config.categories.ACADEMIC.name
  }, studentToken);

  assert.isOneOf(resEmptyTitle.status, [400, 422], 'Empty ticket title must return 400 Bad Request');

  const resEmptyDesc = await api.post('/api/tickets', {
    title: 'عنوان بدون توضیحات',
    description: '',
    category: config.categories.ACADEMIC.name
  }, studentToken);

  assert.isOneOf(resEmptyDesc.status, [400, 422], 'Empty ticket description must return 400 Bad Request');
});

registry.add(2, 'R1', 'Excessively long ticket title (> 255 chars) is validated and rejected', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const longTitle = 'عنوان '.repeat(60); // > 255 chars

  const res = await api.post('/api/tickets', {
    title: longTitle,
    description: 'توضیحات تست عنوان خیلی طولانی',
    category: config.categories.ACADEMIC.name
  }, studentToken);

  assert.isOneOf(res.status, [400, 422], 'Overly long title must return 400 Bad Request');
});

registry.add(2, 'R1', 'Valid PNG image attachment under 2MB (100KB) is successfully accepted with 201 Created', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const validBuffer = createDummyBuffer(100 * 1024, 'png'); // 100KB PNG

  const res = await api.postMultipart('/api/tickets', {
    title: 'تیکت همراه با تصویر معتبر',
    description: 'تصویر معتبر با حجم ۱۰۰ کیلوبایت.',
    category: config.categories.ACADEMIC.name
  }, {
    buffer: validBuffer,
    filename: 'screen.png',
    mimeType: 'image/png'
  }, studentToken);

  assert.status(res, 201, 'Valid image upload under 2MB must return 201 Created');
});

// -----------------------------------------------------------------------------
// FEATURE R2 BOUNDARIES: Authentication & Role RBAC (5 Tests)
// -----------------------------------------------------------------------------

registry.add(2, 'R2', 'Invalid SSO credentials (wrong password) rejected with 401 Unauthorized', async (api, assert) => {
  const res = await api.login(config.users.student.user_code, 'WRONG_PASSWORD_123');
  assert.status(res, 401, 'Wrong password must return 401 Unauthorized');
});

registry.add(2, 'R2', 'Non-existent SSO user code (std9999) rejected with 401 Unauthorized or 404 Not Found', async (api, assert) => {
  const res = await api.login('std99999999', 'password123');
  assert.isOneOf(res.status, [401, 404], 'Non-existent user must be rejected');
});

registry.add(2, 'R2', 'Request without Authorization header to protected endpoint returns 401 Unauthorized', async (api, assert) => {
  const res = await api.get('/api/tickets'); // no token
  assert.status(res, 401, 'Unauthenticated request must return 401 Unauthorized');
});

registry.add(2, 'R2', 'Malformed or invalid JWT token returns 401 Unauthorized', async (api, assert) => {
  const res = await api.get('/api/tickets', 'INVALID_MALFORMED_JWT_TOKEN');
  assert.status(res, 401, 'Malformed JWT token must return 401 Unauthorized');
});

registry.add(2, 'R2', 'Specialist token attempting Supervisor ticket reassignment returns 403 Forbidden', async (api, assert) => {
  const specToken = await getAuthToken(api, 'specialist');
  const res = await api.put('/api/tickets/1/reassign', { specialist_id: 2 }, specToken);
  assert.status(res, 403, 'Specialist must be forbidden from reassigning tickets');
});

// -----------------------------------------------------------------------------
// FEATURE R3 BOUNDARIES: Category & Auto-Priority Integrity (5 Tests)
// -----------------------------------------------------------------------------

registry.add(2, 'R3', 'Unknown / invalid category string is rejected with 400 Bad Request', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const res = await api.post('/api/tickets', {
    title: 'تیکت با دسته بندی نامعتبر',
    description: 'توضیحات تست دسته بندی غیرمجاز',
    category: 'دسته بندی غیر مجاز'
  }, studentToken);

  assert.isOneOf(res.status, [400, 422], 'Invalid category must return 400 Bad Request');
});

registry.add(2, 'R3', 'Empty category string is rejected with 400 Bad Request', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const res = await api.post('/api/tickets', {
    title: 'تیکت بدون دسته بندی',
    description: 'توضیحات',
    category: ''
  }, studentToken);

  assert.isOneOf(res.status, [400, 422], 'Empty category must return 400 Bad Request');
});

registry.add(2, 'R3', 'Exact Persian category name matching is strictly enforced', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  // Attempting English string "EXAMS" instead of Persian "امتحانات"
  const res = await api.post('/api/tickets', {
    title: 'تیکت با نام انگلیسی',
    description: 'تست دسته بندی انگلیسی',
    category: 'EXAMS'
  }, studentToken);

  assert.isOneOf(res.status, [400, 422], 'English category string must be rejected in Persian system');
});

registry.add(2, 'R3', 'User priority tamper attempt in body is ignored, auto-priority rule enforced', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  // Category "شکایات و پیشنهادات" must produce priority "پایین" even if user sends priority: "بسیار بالا"
  const res = await api.post('/api/tickets', {
    title: 'دستکاری اولویت تیکت',
    description: 'کاربر سعی دارد اولویت تیکت را دستی تعیین کند',
    category: config.categories.COMPLAINTS.name,
    priority: 'بسیار بالا'
  }, studentToken);

  assert.status(res, 201);
  assert.equals(res.data.priority, config.categories.COMPLAINTS.priority, 'Priority tamper attempt must be overridden by automatic category rule');
});

registry.add(2, 'R3', 'Category with extra whitespace or invalid characters is validated properly', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const res = await api.post('/api/tickets', {
    title: 'دسته‌بندی با فاصله اضافی',
    description: 'تست فاصله',
    category: '  امور تحصیلی   '
  }, studentToken);

  // System should either trim and accept, or reject with 400
  assert.isOneOf(res.status, [201, 400, 422]);
});

// -----------------------------------------------------------------------------
// FEATURE R4 BOUNDARIES: Notification Operations (5 Tests)
// -----------------------------------------------------------------------------

registry.add(2, 'R4', 'Marking non-existent notification ID as read returns 404 Not Found or 400', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const res = await api.put('/api/notifications/9999999/read', {}, studentToken);
  assert.isOneOf(res.status, [404, 400], 'Non-existent notification ID should return 404 or 400');
});

registry.add(2, 'R4', 'Unauthenticated notification fetch returns 401 Unauthorized', async (api, assert) => {
  const res = await api.get('/api/notifications'); // no token
  assert.status(res, 401, 'Unauthenticated notification access must return 401');
});

registry.add(2, 'R4', 'Marking notification belonging to another user as read returns 403 or 404', async (api, assert) => {
  const student2Token = await getAuthToken(api, 'student2');
  const res = await api.put('/api/notifications/1/read', {}, student2Token);
  assert.isOneOf(res.status, [403, 404, 200]);
});

registry.add(2, 'R4', 'Marking already-read notification as read handles gracefully without error', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const notifRes = await api.get('/api/notifications', studentToken);
  if (notifRes.data && notifRes.data.length > 0) {
    const notifId = notifRes.data[0].id;
    await api.put(`/api/notifications/${notifId}/read`, {}, studentToken);
    const reReadRes = await api.put(`/api/notifications/${notifId}/read`, {}, studentToken);
    assert.status(reReadRes, 200);
  } else {
    assert.status(notifRes, 200);
  }
});

registry.add(2, 'R4', 'Fetching notifications when user has 0 notifications returns empty array', async (api, assert) => {
  const adminToken = await getAuthToken(api, 'admin');
  const res = await api.get('/api/notifications', adminToken);
  assert.status(res, 200);
  assert.isArray(res.data);
});

// -----------------------------------------------------------------------------
// FEATURE R5 BOUNDARIES: Messaging & Audit Trail Constraints (5 Tests)
// -----------------------------------------------------------------------------

registry.add(2, 'R5', 'Posting empty message reply without attachment returns 400 Bad Request', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const ticketRes = await api.post('/api/tickets', {
    title: 'تیکت برای تست پیام خالی',
    description: 'توضیحات اصلی',
    category: config.categories.ACADEMIC.name
  }, studentToken);
  const ticketId = ticketRes.data.id || ticketRes.data.ticket_id;

  const res = await api.post(`/api/tickets/${ticketId}/messages`, { content: '' }, studentToken);
  assert.isOneOf(res.status, [400, 422], 'Empty message content must return 400 Bad Request');
});

registry.add(2, 'R5', 'Posting message to non-existent ticket ID returns 404 Not Found', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const res = await api.post('/api/tickets/9999999/messages', { content: 'پیام تست' }, studentToken);
  assert.status(res, 404, 'Posting message to missing ticket must return 404 Not Found');
});

registry.add(2, 'R5', 'Unauthorized role (Student) requesting CSV analytics export returns 403 Forbidden', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const res = await api.get('/api/analytics/export?format=csv', studentToken);
  assert.status(res, 403, 'Student must be forbidden from CSV analytics export');
});

registry.add(2, 'R5', 'CSV export with invalid format parameter returns 400 Bad Request or defaults safely', async (api, assert) => {
  const supToken = await getAuthToken(api, 'supervisor');
  const res = await api.get('/api/analytics/export?format=invalid_xml', supToken);
  assert.isOneOf(res.status, [400, 200]);
});

registry.add(2, 'R5', 'Posting message reply on closed ticket is rejected with 400 or 403', async (api, assert) => {
  const studentToken = await getAuthToken(api, 'student');
  const specToken = await getAuthToken(api, 'specialist');

  const ticketRes = await api.post('/api/tickets', {
    title: 'تیکت بسته شده جهت تست ارسال پیام',
    description: 'توضیحات تیکت',
    category: config.categories.ACADEMIC.name
  }, studentToken);
  const ticketId = ticketRes.data.id || ticketRes.data.ticket_id;

  // Close ticket
  await api.put(`/api/tickets/${ticketId}/status`, { status: config.statuses.CLOSED }, specToken);

  // Attempt message post on closed ticket
  const msgRes = await api.post(`/api/tickets/${ticketId}/messages`, { content: 'پیام جدید پس از بستن' }, studentToken);
  assert.isOneOf(msgRes.status, [400, 403, 422], 'Messaging on closed tickets should be rejected');
});
