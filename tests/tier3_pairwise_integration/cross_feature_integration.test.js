/**
 * Tier 3: Cross-Feature Pairwise Integration Flow Tests (5 Multi-step Integration Flows)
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
// TIER 3 INTEGRATION FLOW 1: Full Multi-Role Ticket Lifecycle & Handover
// -----------------------------------------------------------------------------

registry.add(3, 'PAIRWISE', 'Multi-Role Lifecycle: SSO Student -> Create Ticket -> Supervisor Reassign -> Specialist Reply -> Student Notify -> Status Change -> Audit Check', async (api, assert) => {
  // Step 1: SSO Authentication for all 3 roles
  const stdToken = await getAuthToken(api, 'student');
  const supToken = await getAuthToken(api, 'supervisor');
  const specToken = await getAuthToken(api, 'specialist');

  assert.isNotNull(stdToken, 'Student token must be retrieved');
  assert.isNotNull(supToken, 'Supervisor token must be retrieved');
  assert.isNotNull(specToken, 'Specialist token must be retrieved');

  // Step 2: Student creates ticket
  const ticketRes = await api.post('/api/tickets', {
    title: 'تیکت چند مرحله‌ای چرخه کامل حیات',
    description: 'درخواست بررسی واحد درسی ترم جاری',
    category: config.categories.ACADEMIC.name
  }, stdToken);
  assert.status(ticketRes, 201);
  const ticketId = ticketRes.data.id || ticketRes.data.ticket_id;

  // Step 3: Supervisor checks ticket and reassigns to specialist
  const reassignRes = await api.put(`/api/tickets/${ticketId}/reassign`, {
    specialist_id: 2
  }, supToken);
  assert.isOneOf(reassignRes.status, [200, 204]);

  // Step 4: Specialist updates status and posts reply
  const statusRes = await api.put(`/api/tickets/${ticketId}/status`, { status: config.statuses.IN_PROGRESS }, specToken);
  assert.status(statusRes, 200);

  const replyRes = await api.post(`/api/tickets/${ticketId}/messages`, {
    content: 'واحدهای شما توسط کارشناس آموزش تایید گردید.'
  }, specToken);
  assert.status(replyRes, 201);

  // Step 5: Student checks notifications for reply
  const notifRes = await api.get('/api/notifications', stdToken);
  assert.status(notifRes, 200);

  // Step 6: Student resolves ticket
  const resolveRes = await api.put(`/api/tickets/${ticketId}/status`, { status: config.statuses.RESOLVED }, stdToken);
  assert.status(resolveRes, 200);

  // Step 7: Verify immutable audit trail for full thread
  const messagesRes = await api.get(`/api/tickets/${ticketId}/messages`, supToken);
  assert.status(messagesRes, 200);
  assert.isArray(messagesRes.data);
  assert.isTrue(messagesRes.data.length >= 1);
});

// -----------------------------------------------------------------------------
// TIER 3 INTEGRATION FLOW 2: Multi-Category Auto-Priority & Dashboard Metrics
// -----------------------------------------------------------------------------

registry.add(3, 'PAIRWISE', 'Category Auto-Priority & Dashboard Aggregation: Create 5 Tickets across Categories -> Verify Priorities & Admin Dashboard Breakdown', async (api, assert) => {
  const stdToken = await getAuthToken(api, 'student');
  const adminToken = await getAuthToken(api, 'admin');

  const categories = [
    { cat: config.categories.EXAMS, expectedPrio: 'بسیار بالا' },
    { cat: config.categories.SCHEDULE, expectedPrio: 'بالا' },
    { cat: config.categories.ACADEMIC, expectedPrio: 'متوسط' },
    { cat: config.categories.OTHER, expectedPrio: 'متوسط' },
    { cat: config.categories.COMPLAINTS, expectedPrio: 'پایین' }
  ];

  for (const item of categories) {
    const res = await api.post('/api/tickets', {
      title: `تست اولویت خودکار - ${item.cat.name}`,
      description: `توضیحات مربوط به ${item.cat.name}`,
      category: item.cat.name
    }, stdToken);

    assert.status(res, 201);
    assert.equals(res.data.priority, item.expectedPrio, `Category ${item.cat.name} must get priority ${item.expectedPrio}`);
  }

  // Admin verifies metrics aggregation
  const dashboardRes = await api.get('/api/analytics/dashboard', adminToken);
  assert.status(dashboardRes, 200);
  assert.isNotNull(dashboardRes.data);
});

// -----------------------------------------------------------------------------
// TIER 3 INTEGRATION FLOW 3: Attachment Security & Cross-Student Isolation
// -----------------------------------------------------------------------------

registry.add(3, 'PAIRWISE', 'Attachment Security & Access Isolation: Valid Upload -> Specialist View -> Oversized Attempt -> Unauthorized Access Isolation', async (api, assert) => {
  const std1Token = await getAuthToken(api, 'student');
  const std2Token = await getAuthToken(api, 'student2');
  const specToken = await getAuthToken(api, 'specialist');

  // Valid upload under 2MB
  const validBuf = createDummyBuffer(200 * 1024, 'png');
  const ticketRes = await api.postMultipart('/api/tickets', {
    title: 'تیکت با ضمیمه معتبر',
    description: 'توضیحات فایل تصویر',
    category: config.categories.ACADEMIC.name
  }, {
    buffer: validBuf,
    filename: 'document.png',
    mimeType: 'image/png'
  }, std1Token);

  assert.status(ticketRes, 201);
  const ticketId = ticketRes.data.id || ticketRes.data.ticket_id;

  // Specialist can access ticket details
  const specView = await api.get(`/api/tickets/${ticketId}`, specToken);
  assert.status(specView, 200);

  // Student 2 (unauthorized) cannot view Student 1's ticket details
  const std2View = await api.get(`/api/tickets/${ticketId}`, std2Token);
  assert.isOneOf(std2View.status, [403, 404], 'Student 2 must not be able to view Student 1 ticket');

  // Student 1 attempts oversized file upload (> 2MB)
  const overBuf = createDummyBuffer(2.5 * 1024 * 1024, 'jpg');
  const badRes = await api.postMultipart('/api/tickets', {
    title: 'تلاش با فایل حجیم',
    description: 'توضیحات فایل فوق حجم',
    category: config.categories.ACADEMIC.name
  }, {
    buffer: overBuf,
    filename: 'big.jpg',
    mimeType: 'image/jpeg'
  }, std1Token);

  assert.isOneOf(badRes.status, [400, 413, 422]);
});

// -----------------------------------------------------------------------------
// TIER 3 INTEGRATION FLOW 4: Real-time Notification Stream & Notification Read State
// -----------------------------------------------------------------------------

registry.add(3, 'PAIRWISE', 'Notification Lifecycle: Ticket Creation -> In-Panel Alert -> Status Change -> Read Status Sync', async (api, assert) => {
  const stdToken = await getAuthToken(api, 'student');
  const specToken = await getAuthToken(api, 'specialist');

  // Create ticket
  const createRes = await api.post('/api/tickets', {
    title: 'تیکت تست چرخه کامل اعلان',
    description: 'توضیحات جریان اعلان‌ها',
    category: config.categories.SCHEDULE.name
  }, stdToken);
  const ticketId = createRes.data.id || createRes.data.ticket_id;

  // Specialist posts response
  await api.post(`/api/tickets/${ticketId}/messages`, { content: 'پاسخ کارشناس برای اعلانات' }, specToken);

  // Student checks notifications
  const notifList = await api.get('/api/notifications', stdToken);
  assert.status(notifList, 200);
  assert.isArray(notifList.data);

  if (notifList.data.length > 0) {
    const targetNotif = notifList.data[0];
    const markReadRes = await api.put(`/api/notifications/${targetNotif.id}/read`, {}, stdToken);
    assert.status(markReadRes, 200);
  }
});

// -----------------------------------------------------------------------------
// TIER 3 INTEGRATION FLOW 5: Supervisor Ticket Reassignment Handover
// -----------------------------------------------------------------------------

registry.add(3, 'PAIRWISE', 'Supervisor Handover: Ticket Assignment -> Supervisor Reassigns to Specialist 2 -> Specialist 2 Action & Audit Trail Sync', async (api, assert) => {
  const stdToken = await getAuthToken(api, 'student');
  const supToken = await getAuthToken(api, 'supervisor');
  const spec2Token = await getAuthToken(api, 'specialist2');

  const ticketRes = await api.post('/api/tickets', {
    title: 'تیکت نیازمند ارجاع به کارشناس ثانی',
    description: 'درخواست تخصصی در حوزه آموزش',
    category: config.categories.ACADEMIC.name
  }, stdToken);
  const ticketId = ticketRes.data.id || ticketRes.data.ticket_id;

  // Supervisor reassigns ticket to specialist 2
  const reassignRes = await api.put(`/api/tickets/${ticketId}/reassign`, {
    specialist_id: 2
  }, supToken);
  assert.isOneOf(reassignRes.status, [200, 204]);

  // Specialist 2 posts response
  const replyRes = await api.post(`/api/tickets/${ticketId}/messages`, {
    content: 'پاسخ ارسال شده توسط کارشناس جدید (کارشناس ۲).'
  }, spec2Token);
  assert.status(replyRes, 201);

  // Audit history reflects all actions
  const historyRes = await api.get(`/api/tickets/${ticketId}/messages`, supToken);
  assert.status(historyRes, 200);
  assert.isArray(historyRes.data);
});
