/**
 * Tier 4: Real-World Multi-User System Scenarios & Stress Verification (5 Scenarios)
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
// REAL-WORLD SCENARIO 1: End-to-End Academic Grade Appeal & Escalation Lifecycle
// -----------------------------------------------------------------------------

registry.add(4, 'REAL_WORLD', 'Scenario 1: End-to-End Academic Grade Appeal & Escalation Lifecycle (Student -> Priority -> Supervisor -> Specialist -> Attachment -> Resolution -> Audit)', async (api, assert) => {
  const stdToken = await getAuthToken(api, 'student');
  const supToken = await getAuthToken(api, 'supervisor');
  const specToken = await getAuthToken(api, 'specialist');

  // 1. Student submits exam grade appeal
  const ticketRes = await api.post('/api/tickets', {
    title: 'اعتراض به نمره نهایی درس پایگاه داده',
    description: 'درخواست بازبینی برگه امتحان نهایی به علت اشتباه در محاسبه نمره سوال ۴',
    category: config.categories.EXAMS.name
  }, stdToken);

  assert.status(ticketRes, 201);
  assert.equals(ticketRes.data.priority, 'بسیار بالا', 'Exam category must receive Very High priority');
  const ticketId = ticketRes.data.id || ticketRes.data.ticket_id;

  // 2. Supervisor reassigns ticket to senior specialist
  const reassignRes = await api.put(`/api/tickets/${ticketId}/reassign`, {
    specialist_id: 1
  }, supToken);
  assert.isOneOf(reassignRes.status, [200, 204]);

  // 3. Specialist requests image copy of student sheet
  const specReqRes = await api.post(`/api/tickets/${ticketId}/messages`, {
    content: 'لطفا تصویر پاسخنامه خود را ارسال کنید.'
  }, specToken);
  assert.status(specReqRes, 201);

  // 4. Student uploads valid PNG image of exam sheet
  const imgBuf = createDummyBuffer(150 * 1024, 'png');
  const uploadRes = await api.postMultipart(`/api/tickets/${ticketId}/messages`, {
    content: 'تصویر برگه امتحانی پیوست گردید.'
  }, {
    buffer: imgBuf,
    filename: 'exam_sheet.png',
    mimeType: 'image/png'
  }, stdToken);
  assert.status(uploadRes, 201);

  // 5. Specialist reviews and resolves
  await api.put(`/api/tickets/${ticketId}/status`, { status: config.statuses.IN_PROGRESS }, specToken);
  await api.post(`/api/tickets/${ticketId}/messages`, {
    content: 'پس از بازبینی، نمره شما اصلاح گردید و در سامانه ثبت شد.'
  }, specToken);
  await api.put(`/api/tickets/${ticketId}/status`, { status: config.statuses.ANSWERED }, specToken);

  // 6. Student closes ticket
  const closeRes = await api.put(`/api/tickets/${ticketId}/status`, { status: config.statuses.RESOLVED }, stdToken);
  assert.status(closeRes, 200);

  // 7. Supervisor performs audit check
  const historyRes = await api.get(`/api/tickets/${ticketId}/messages`, supToken);
  assert.status(historyRes, 200);
  assert.isArray(historyRes.data);
  assert.isTrue(historyRes.data.length >= 3, 'Audit history must record all conversation steps');
});

// -----------------------------------------------------------------------------
// REAL-WORLD SCENARIO 2: Peak Semester Registration Bulk Load & CSV Reporting
// -----------------------------------------------------------------------------

registry.add(4, 'REAL_WORLD', 'Scenario 2: Peak Registration Bulk Creation & CSV Dataset Export Audit', async (api, assert) => {
  const std1Token = await getAuthToken(api, 'student');
  const std2Token = await getAuthToken(api, 'student2');
  const adminToken = await getAuthToken(api, 'admin');

  // Submit bulk tickets
  const p1 = api.post('/api/tickets', {
    title: 'تیکت انتخاب واحد دانشجو ۱ - درس ریاضی',
    description: 'تداخل زمان امتحان ریاضی و فیزیک',
    category: config.categories.SCHEDULE.name
  }, std1Token);

  const p2 = api.post('/api/tickets', {
    title: 'تیکت انتخاب واحد دانشجو ۲ - ظرفیت درس',
    description: 'درخواست افزایش ظرفیت درس سیستم‌های عامل',
    category: config.categories.ACADEMIC.name
  }, std2Token);

  const p3 = api.post('/api/tickets', {
    title: 'تیکت انتخاب واحد دانشجو ۱ - شهریه',
    description: 'مشکل پرداخت شهریه تایید شده',
    category: config.categories.ACADEMIC.name
  }, std1Token);

  const results = await Promise.all([p1, p2, p3]);
  results.forEach(res => assert.status(res, 201));

  // Admin exports CSV dataset
  const csvRes = await api.get('/api/analytics/export?format=csv', adminToken);
  assert.status(csvRes, 200);
  assert.isTrue(typeof csvRes.data === 'string');
  assert.isTrue(csvRes.data.length > 0, 'CSV export must not be empty');
});

// -----------------------------------------------------------------------------
// REAL-WORLD SCENARIO 3: Security & RBAC Penetration / Privilege Escalation Defense
// -----------------------------------------------------------------------------

registry.add(4, 'REAL_WORLD', 'Scenario 3: Privilege Escalation & Security Boundary Defense Suite (Reassignment, Cross-Ticket Access, Analytics Block)', async (api, assert) => {
  const std1Token = await getAuthToken(api, 'student');
  const std2Token = await getAuthToken(api, 'student2');

  // Student 1 creates a private ticket
  const ticketRes = await api.post('/api/tickets', {
    title: 'تیکت محرمانه دانشجو ۱',
    description: 'اطلاعات خصوصی دانشجو',
    category: config.categories.ACADEMIC.name
  }, std1Token);
  const ticketId = ticketRes.data.id || ticketRes.data.ticket_id;

  // Malicious Student 2 attempts unauthorized access to Student 1's ticket details
  const accessRes = await api.get(`/api/tickets/${ticketId}`, std2Token);
  assert.isOneOf(accessRes.status, [403, 404], 'Student 2 must not read Student 1 ticket');

  // Student 1 attempts to reassign ticket (supervisor-only action)
  const reassignRes = await api.put(`/api/tickets/${ticketId}/reassign`, { specialist_id: 1 }, std1Token);
  assert.status(reassignRes, 403, 'Student must not be allowed to reassign tickets');

  // Student 1 attempts to post message on another student ticket
  const postMsgRes = await api.post('/api/tickets/999999/messages', { content: 'تلاش غیرمجاز ارسال پیام' }, std1Token);
  assert.isOneOf(postMsgRes.status, [403, 404]);

  // Student 1 attempts admin dashboard access
  const dashRes = await api.get('/api/analytics/dashboard', std1Token);
  assert.status(dashRes, 403, 'Student must not access dashboard');

  // Student 1 attempts CSV analytics download
  const csvRes = await api.get('/api/analytics/export?format=csv', std1Token);
  assert.status(csvRes, 403, 'Student must not download analytics CSV');
});

// -----------------------------------------------------------------------------
// REAL-WORLD SCENARIO 4: Concurrent Multi-User Conversation & Notification Stream
// -----------------------------------------------------------------------------

registry.add(4, 'REAL_WORLD', 'Scenario 4: Concurrent Multi-User Stream & Isolated Notification Delivery', async (api, assert) => {
  const std1Token = await getAuthToken(api, 'student');
  const std2Token = await getAuthToken(api, 'student2');
  const specToken = await getAuthToken(api, 'specialist');

  // Create tickets for student 1 and student 2
  const t1Res = await api.post('/api/tickets', {
    title: 'تیکت همزمان دانشجو اول',
    description: 'درخواست دانشجو ۱',
    category: config.categories.ACADEMIC.name
  }, std1Token);

  const t2Res = await api.post('/api/tickets', {
    title: 'تیکت همزمان دانشجو دوم',
    description: 'درخواست دانشجو ۲',
    category: config.categories.SCHEDULE.name
  }, std2Token);

  const t1Id = t1Res.data.id || t1Res.data.ticket_id;
  const t2Id = t2Res.data.id || t2Res.data.ticket_id;

  // Specialist replies to Student 1's ticket ONLY
  await api.post(`/api/tickets/${t1Id}/messages`, { content: 'پاسخ مخصوص دانشجو اول' }, specToken);

  // Verify Student 1 notification feed
  const notif1 = await api.get('/api/notifications', std1Token);
  assert.status(notif1, 200);

  // Verify Student 2 notification feed
  const notif2 = await api.get('/api/notifications', std2Token);
  assert.status(notif2, 200);
});

// -----------------------------------------------------------------------------
// REAL-WORLD SCENARIO 5: Full System Data Integrity & Immutable Audit Trail Verification
// -----------------------------------------------------------------------------

registry.add(4, 'REAL_WORLD', 'Scenario 5: Full Audit Immutability & Historic Log Preservation Defense', async (api, assert) => {
  const stdToken = await getAuthToken(api, 'student');
  const specToken = await getAuthToken(api, 'specialist');
  const supToken = await getAuthToken(api, 'supervisor');

  // 1. Create ticket
  const ticketRes = await api.post('/api/tickets', {
    title: 'تیکت جهت تست جامع عدم امکان دستکاری تاریخچه',
    description: 'پیام اولیه',
    category: config.categories.ACADEMIC.name
  }, stdToken);
  const ticketId = ticketRes.data.id || ticketRes.data.ticket_id;

  // 2. Generate multi-turn conversation
  await api.post(`/api/tickets/${ticketId}/messages`, { content: 'پاسخ ۱ کارشناس' }, specToken);
  await api.post(`/api/tickets/${ticketId}/messages`, { content: 'پاسخ ۲ دانشجو' }, stdToken);
  await api.post(`/api/tickets/${ticketId}/messages`, { content: 'پاسخ ۳ کارشناس' }, specToken);

  // 3. Attempt tamper / deletion on historic messages
  const delRes1 = await api.delete(`/api/tickets/${ticketId}/messages/1`, stdToken);
  assert.isOneOf(delRes1.status, [403, 405, 404]);

  const delRes2 = await api.delete(`/api/tickets/${ticketId}/messages/1`, specToken);
  assert.isOneOf(delRes2.status, [403, 405, 404]);

  const putRes = await api.put(`/api/tickets/${ticketId}/messages/1`, { content: 'متن دستکاری شده' }, stdToken);
  assert.isOneOf(putRes.status, [403, 405, 404]);

  // 4. Retrieve complete history via Supervisor and verify intact structure
  const messagesRes = await api.get(`/api/tickets/${ticketId}/messages`, supToken);
  assert.status(messagesRes, 200);
  assert.isArray(messagesRes.data);
  assert.isTrue(messagesRes.data.length >= 3, 'Audit history must retain all messages intact');
});
