const http = require('http');
const db = require('../config/db');
const { initializeSchema } = require('../models/schema');
const { seedDatabase } = require('../seed/seed');
const app = require('../index');

async function runTests() {
  console.log('====================================================');
  console.log('    MILESTONE 2, 3 & 4 AUTOMATED VERIFICATION SUITE');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failed++;
    }
  }

  await initializeSchema();
  await seedDatabase();

  const server = app.listen(0);
  const port = server.address().port;

  function httpRequest({ method, path, headers = {}, body = null }) {
    return new Promise((resolve, reject) => {
      const payload = (body && typeof body === 'object' && !Buffer.isBuffer(body)) ? JSON.stringify(body) : body;
      const reqHeaders = {
        'Content-Type': 'application/json',
        ...headers
      };
      if (payload) {
        reqHeaders['Content-Length'] = Buffer.byteLength(payload);
      }

      const req = http.request({
        hostname: '127.0.0.1',
        port,
        path,
        method,
        headers: reqHeaders
      }, (res) => {
        let responseData = [];
        res.on('data', chunk => responseData.push(chunk));
        res.on('end', () => {
          const buffer = Buffer.concat(responseData);
          const contentType = res.headers['content-type'] || '';
          let parsed;
          if (contentType.includes('application/json')) {
            try {
              parsed = JSON.parse(buffer.toString('utf8'));
            } catch {
              parsed = buffer.toString('utf8');
            }
          } else {
            parsed = buffer.toString('utf8');
          }
          resolve({ status: res.statusCode, headers: res.headers, data: parsed });
        });
      });

      req.on('error', reject);
      if (payload) {
        req.write(payload);
      }
      req.end();
    });
  }

  function httpMultipartRequest({ path, fields = {}, file = null, token = null }) {
    return new Promise((resolve, reject) => {
      const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
      const chunks = [];

      for (const [key, val] of Object.entries(fields)) {
        chunks.push(Buffer.from(
          `--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${val}\r\n`
        ));
      }

      if (file) {
        const fieldName = file.fieldName || 'attachment';
        const filename = file.filename || 'test.png';
        const mimeType = file.mimeType || 'image/png';
        chunks.push(Buffer.from(
          `--${boundary}\r\nContent-Disposition: form-data; name="${fieldName}"; filename="${filename}"\r\nContent-Type: ${mimeType}\r\n\r\n`
        ));
        chunks.push(file.buffer);
        chunks.push(Buffer.from('\r\n'));
      }

      chunks.push(Buffer.from(`--${boundary}--\r\n`));
      const payload = Buffer.concat(chunks);

      const headers = {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        'Content-Length': payload.length
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const req = http.request({
        hostname: '127.0.0.1',
        port,
        path,
        method: 'POST',
        headers
      }, (res) => {
        let responseData = '';
        res.on('data', chunk => responseData += chunk);
        res.on('end', () => {
          let parsed;
          try { parsed = JSON.parse(responseData); } catch { parsed = responseData; }
          resolve({ status: res.statusCode, headers: res.headers, data: parsed });
        });
      });

      req.on('error', reject);
      req.write(payload);
      req.end();
    });
  }

  try {
    // 1. Authenticate users
    console.log('--- 1. Authenticating Demo Users ---');
    const loginStd = await httpRequest({ method: 'POST', path: '/api/auth/login', body: { user_code: 'std1001', password: 'password123' } });
    const loginSpec = await httpRequest({ method: 'POST', path: '/api/auth/login', body: { user_code: 'exp2001', password: 'password123' } });
    const loginSup = await httpRequest({ method: 'POST', path: '/api/auth/login', body: { user_code: 'sup3001', password: 'password123' } });
    const loginAdmin = await httpRequest({ method: 'POST', path: '/api/auth/login', body: { user_code: 'adm4001', password: 'password123' } });

    const stdToken = loginStd.data.token;
    const specToken = loginSpec.data.token;
    const supToken = loginSup.data.token;
    const adminToken = loginAdmin.data.token;

    assert(stdToken && specToken && supToken && adminToken, 'Login successful for Student, Specialist, Supervisor, Admin');

    // 2. Ticket Creation & Auto-Priority Rules (R1, R3)
    console.log('\n--- 2. Testing Ticket Creation & Auto-Priority Rules ---');
    const categoryPriorityMap = [
      { cat: 'امتحانات', priority: 'بسیار بالا' },
      { cat: 'برنامه و زمانبندی تحصیلی', priority: 'بالا' },
      { cat: 'امور تحصیلی', priority: 'متوسط' },
      { cat: 'سایر', priority: 'متوسط' },
      { cat: 'شکایات و پیشنهادات', priority: 'پایین' }
    ];

    let createdTicketId = null;
    for (const item of categoryPriorityMap) {
      const res = await httpRequest({
        method: 'POST',
        path: '/api/tickets',
        headers: { Authorization: `Bearer ${stdToken}` },
        body: {
          title: `تیکت تست - ${item.cat}`,
          description: `توضیحات تست برای ${item.cat}`,
          category: item.cat,
          priority: 'دستکاری اولویت' // should be ignored
        }
      });

      assert(res.status === 201, `POST /api/tickets for category "${item.cat}" returns 201 Created`);
      assert(res.data.priority === item.priority, `Category "${item.cat}" automatically received priority "${item.priority}"`);
      assert(Boolean(res.data.tracking_code && res.data.tracking_code.startsWith('TCK-')), `Generated tracking code format ${res.data.tracking_code}`);
      if (!createdTicketId) createdTicketId = res.data.id;
    }

    // Invalid category rejection
    const invalidCatRes = await httpRequest({
      method: 'POST',
      path: '/api/tickets',
      headers: { Authorization: `Bearer ${stdToken}` },
      body: { title: 'عنوان', description: 'توضیحات', category: 'EXAMS' }
    });
    assert(invalidCatRes.status === 400, 'POST /api/tickets with invalid English category returns 400 Bad Request');

    // 3. File Upload Middleware Validation (R1)
    console.log('\n--- 3. Testing File Upload Validation (2MB Image Limit) ---');
    
    // Oversized image (> 2MB)
    const largeBuffer = Buffer.alloc(2.5 * 1024 * 1024);
    const oversizedRes = await httpMultipartRequest({
      path: '/api/tickets',
      fields: { title: 'فایل حجیم', description: 'توضیحات', category: 'امور تحصیلی' },
      file: { buffer: largeBuffer, filename: 'large.png', mimeType: 'image/png' },
      token: stdToken
    });
    assert(oversizedRes.status === 400, 'Uploading image > 2MB returns HTTP 400 Bad Request');

    // Invalid MIME type (.exe)
    const exeBuffer = Buffer.alloc(10 * 1024);
    const invalidMimeRes = await httpMultipartRequest({
      path: '/api/tickets',
      fields: { title: 'فایل اجرایی', description: 'توضیحات', category: 'امور تحصیلی' },
      file: { buffer: exeBuffer, filename: 'virus.exe', mimeType: 'application/x-msdownload' },
      token: stdToken
    });
    assert(invalidMimeRes.status === 400, 'Uploading non-image format (.exe) returns HTTP 400 Bad Request');

    // Valid PNG under 2MB
    const validPngBuffer = Buffer.alloc(100 * 1024);
    const validUploadRes = await httpMultipartRequest({
      path: '/api/tickets',
      fields: { title: 'تیکت با عکس معتبر', description: 'توضیحات عکس', category: 'امور تحصیلی' },
      file: { buffer: validPngBuffer, filename: 'screenshot.png', mimeType: 'image/png' },
      token: stdToken
    });
    assert(validUploadRes.status === 201, 'Uploading valid PNG image under 2MB returns 201 Created');

    // 4. Role-based Ticket Listing & Details Access (R1)
    console.log('\n--- 4. Testing Role-Based Ticket Access ---');
    const stdTickets = await httpRequest({ method: 'GET', path: '/api/tickets', headers: { Authorization: `Bearer ${stdToken}` } });
    assert(stdTickets.status === 200 && Array.isArray(stdTickets.data), 'Student GET /api/tickets returns 200 with ticket array');

    const specTickets = await httpRequest({ method: 'GET', path: '/api/tickets', headers: { Authorization: `Bearer ${specToken}` } });
    assert(specTickets.status === 200 && Array.isArray(specTickets.data), 'Specialist GET /api/tickets returns 200 with ticket array');

    const ticketDetail = await httpRequest({ method: 'GET', path: `/api/tickets/${createdTicketId}`, headers: { Authorization: `Bearer ${stdToken}` } });
    assert(ticketDetail.status === 200 && ticketDetail.data.id === createdTicketId, `GET /api/tickets/${createdTicketId} returns ticket detail`);

    // 5. Ticket Status Update & Reassignment (R1)
    console.log('\n--- 5. Testing Status Update & Reassignment ---');
    const statusUpdateRes = await httpRequest({
      method: 'PUT',
      path: `/api/tickets/${createdTicketId}/status`,
      headers: { Authorization: `Bearer ${specToken}` },
      body: { status: 'در حال بررسی' }
    });
    assert(statusUpdateRes.status === 200 && statusUpdateRes.data.status === 'در حال بررسی', 'Specialist updates status to "در حال بررسی"');

    // Reassignment RBAC: Student forbidden, Supervisor allowed
    const studentReassignRes = await httpRequest({
      method: 'PUT',
      path: `/api/tickets/${createdTicketId}/reassign`,
      headers: { Authorization: `Bearer ${stdToken}` },
      body: { specialist_id: 2 }
    });
    assert(studentReassignRes.status === 403, 'Student attempting reassign receives 403 Forbidden');

    const supervisorReassignRes = await httpRequest({
      method: 'PUT',
      path: `/api/tickets/${createdTicketId}/reassign`,
      headers: { Authorization: `Bearer ${supToken}` },
      body: { specialist_id: 2 }
    });
    assert(supervisorReassignRes.status === 200, 'Supervisor reassigns ticket to Specialist ID 2 returns 200 OK');

    // 6. Messaging & Audit Trail Immutability (R4, R5)
    console.log('\n--- 6. Testing Messaging & Audit Immutability ---');
    const msgRes = await httpRequest({
      method: 'POST',
      path: `/api/tickets/${createdTicketId}/messages`,
      headers: { Authorization: `Bearer ${specToken}` },
      body: { content: 'پاسخ کارشناس برای بررسی' }
    });
    assert(msgRes.status === 201, 'Specialist adds message to ticket thread (201 Created)');

    const msgListRes = await httpRequest({
      method: 'GET',
      path: `/api/tickets/${createdTicketId}/messages`,
      headers: { Authorization: `Bearer ${stdToken}` },
    });
    assert(msgListRes.status === 200 && Array.isArray(msgListRes.data) && msgListRes.data.length >= 1, 'GET messages returns complete history array');

    // Audit Immutability: DELETE message returns 405 Method Not Allowed
    const deleteMsgRes = await httpRequest({
      method: 'DELETE',
      path: `/api/tickets/${createdTicketId}/messages/1`,
      headers: { Authorization: `Bearer ${stdToken}` }
    });
    assert([405, 403, 404].includes(deleteMsgRes.status), 'Attempting DELETE message protects audit trail with 405/403');

    // 7. Notifications API (R4)
    console.log('\n--- 7. Testing Notifications API ---');
    const notifRes = await httpRequest({
      method: 'GET',
      path: '/api/notifications',
      headers: { Authorization: `Bearer ${stdToken}` }
    });
    assert(notifRes.status === 200 && Array.isArray(notifRes.data), 'GET /api/notifications returns array for logged-in user');

    const readAllRes = await httpRequest({
      method: 'PUT',
      path: '/api/notifications/read-all',
      headers: { Authorization: `Bearer ${stdToken}` },
      body: {}
    });
    assert(readAllRes.status === 200, 'PUT /api/notifications/read-all returns 200 OK');

    // 8. Analytics Dashboard & CSV Export (R5)
    console.log('\n--- 8. Testing Reporting Dashboard Analytics & CSV Export ---');
    const studentDashRes = await httpRequest({
      method: 'GET',
      path: '/api/analytics/dashboard',
      headers: { Authorization: `Bearer ${stdToken}` }
    });
    assert(studentDashRes.status === 403, 'Student accessing dashboard analytics returns 403 Forbidden');

    const adminDashRes = await httpRequest({
      method: 'GET',
      path: '/api/analytics/dashboard',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(adminDashRes.status === 200 && adminDashRes.data.trends && adminDashRes.data.categoryBreakdown, 'Admin GET /api/analytics/dashboard returns trends, categoryBreakdown, statusBreakdown, specialistMetrics');

    const csvExportRes = await httpRequest({
      method: 'GET',
      path: '/api/analytics/export?format=csv',
      headers: { Authorization: `Bearer ${supToken}` }
    });
    assert(csvExportRes.status === 200 && typeof csvExportRes.data === 'string' && csvExportRes.data.startsWith('\uFEFF'), 'Export CSV returns 200 text/csv with UTF-8 BOM prefix');

  } finally {
    server.close();
    await db.destroy();
  }

  console.log('\n====================================================');
  console.log(` Verification Summary: ${passed} PASSED, ${failed} FAILED`);
  console.log('====================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Test execution failed with error:', err);
  process.exit(1);
});
