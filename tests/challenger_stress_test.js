const http = require('http');
const db = require('../server/config/db');
const { initializeSchema } = require('../server/models/schema');
const { seedDatabase } = require('../server/seed/seed');
const app = require('../server/index');

async function runAdversarialStressTests() {
  console.log('================================================================');
  console.log(' ADVERSARIAL STRESS-TEST SUITE - CHALLENGER 1');
  console.log(' Target: File Upload Security, Auto-Priority, RBAC Enforcement');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;
  const results = [];

  function recordResult(testId, category, title, success, details) {
    if (success) {
      passed++;
      console.log(` [PASS] ${testId} [${category}]: ${title}`);
    } else {
      failed++;
      console.error(` [FAIL] ${testId} [${category}]: ${title} -> ${details}`);
    }
    results.push({ testId, category, title, success, details });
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
            try { parsed = JSON.parse(buffer.toString('utf8')); } catch { parsed = buffer.toString('utf8'); }
          } else {
            parsed = buffer.toString('utf8');
          }
          resolve({ status: res.statusCode, headers: res.headers, data: parsed });
        });
      });

      req.on('error', reject);
      if (payload) req.write(payload);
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
    // Login tokens
    const loginStd = await httpRequest({ method: 'POST', path: '/api/auth/login', body: { user_code: 'std1001', password: 'password123' } });
    const loginSpec = await httpRequest({ method: 'POST', path: '/api/auth/login', body: { user_code: 'exp2001', password: 'password123' } });
    const loginSup = await httpRequest({ method: 'POST', path: '/api/auth/login', body: { user_code: 'sup3001', password: 'password123' } });
    const loginAdmin = await httpRequest({ method: 'POST', path: '/api/auth/login', body: { user_code: 'adm4001', password: 'password123' } });

    const stdToken = loginStd.data.token;
    const specToken = loginSpec.data.token;
    const supToken = loginSup.data.token;
    const adminToken = loginAdmin.data.token;

    console.log('\n--- 1. File Upload Security Stress Tests ---');

    // 1.1 File size exactly 2MB (2 * 1024 * 1024 bytes) - boundary pass
    const exact2MBBuffer = Buffer.alloc(2 * 1024 * 1024);
    const resExact2MB = await httpMultipartRequest({
      path: '/api/tickets',
      fields: { title: 'فایل ۲ مگابایت دقیق', description: 'تست مرزی ۲ مگابایت', category: 'امور تحصیلی' },
      file: { buffer: exact2MBBuffer, filename: 'exact2mb.png', mimeType: 'image/png' },
      token: stdToken
    });
    recordResult('ST-FILE-01', 'File Upload', 'Exact 2MB file boundary (<= 2MB accepted)', resExact2MB.status === 201, `Status: ${resExact2MB.status}`);

    // 1.2 File size 2MB + 1 byte - boundary fail (400)
    const over2MBBuffer = Buffer.alloc(2 * 1024 * 1024 + 1);
    const resOver2MB = await httpMultipartRequest({
      path: '/api/tickets',
      fields: { title: 'فایل بیش از ۲ مگابایت', description: 'تست مرزی ۲ مگابایت + ۱ بایت', category: 'امور تحصیلی' },
      file: { buffer: over2MBBuffer, filename: 'over2mb.png', mimeType: 'image/png' },
      token: stdToken
    });
    recordResult('ST-FILE-02', 'File Upload', '2MB + 1 byte file boundary (> 2MB rejected with 400)', resOver2MB.status === 400, `Status: ${resOver2MB.status}`);

    // 1.3 Disallowed MIME types: text/plain (.txt)
    const resTxt = await httpMultipartRequest({
      path: '/api/tickets',
      fields: { title: 'فایل متنی', description: 'تست فایل txt', category: 'امور تحصیلی' },
      file: { buffer: Buffer.from('hello world'), filename: 'doc.txt', mimeType: 'text/plain' },
      token: stdToken
    });
    recordResult('ST-FILE-03', 'File Upload', 'Disallowed file .txt rejected with 400', resTxt.status === 400, `Status: ${resTxt.status}`);

    // 1.4 Disallowed MIME types: application/x-msdownload (.exe)
    const resExe = await httpMultipartRequest({
      path: '/api/tickets',
      fields: { title: 'فایل اجرایی', description: 'تست فایل exe', category: 'امور تحصیلی' },
      file: { buffer: Buffer.from('MZ...exe'), filename: 'malware.exe', mimeType: 'application/x-msdownload' },
      token: stdToken
    });
    recordResult('ST-FILE-04', 'File Upload', 'Disallowed file .exe rejected with 400', resExe.status === 400, `Status: ${resExe.status}`);

    // 1.5 Disallowed MIME types: text/html (.html)
    const resHtml = await httpMultipartRequest({
      path: '/api/tickets',
      fields: { title: 'فایل html', description: 'تست فایل html', category: 'امور تحصیلی' },
      file: { buffer: Buffer.from('<h1>XSS</h1>'), filename: 'page.html', mimeType: 'text/html' },
      token: stdToken
    });
    recordResult('ST-FILE-05', 'File Upload', 'Disallowed file .html rejected with 400', resHtml.status === 400, `Status: ${resHtml.status}`);

    // 1.6 Disallowed MIME types: application/javascript (.js)
    const resJs = await httpMultipartRequest({
      path: '/api/tickets',
      fields: { title: 'فایل js', description: 'تست فایل js', category: 'امور تحصیلی' },
      file: { buffer: Buffer.from('console.log(1);'), filename: 'script.js', mimeType: 'application/javascript' },
      token: stdToken
    });
    recordResult('ST-FILE-06', 'File Upload', 'Disallowed file .js rejected with 400', resJs.status === 400, `Status: ${resJs.status}`);

    // 1.7 MIME spoofing: content-type image/png with .exe extension
    const resSpoofExt = await httpMultipartRequest({
      path: '/api/tickets',
      fields: { title: 'فایل پسوند نامعتبر', description: 'MIME png اما پسوند exe', category: 'امور تحصیلی' },
      file: { buffer: Buffer.from('fake image'), filename: 'payload.exe', mimeType: 'image/png' },
      token: stdToken
    });
    recordResult('ST-FILE-07', 'File Upload', 'MIME spoofing (image/png + .exe extension) rejected with 400', resSpoofExt.status === 400, `Status: ${resSpoofExt.status}`);

    // 1.8 Extension spoofing: .png extension with text/plain content-type
    const resSpoofMime = await httpMultipartRequest({
      path: '/api/tickets',
      fields: { title: 'فایل MIME نامعتبر', description: 'پسوند png اما MIME text/plain', category: 'امور تحصیلی' },
      file: { buffer: Buffer.from('fake image'), filename: 'payload.png', mimeType: 'text/plain' },
      token: stdToken
    });
    recordResult('ST-FILE-08', 'File Upload', 'Extension spoofing (.png extension + text/plain MIME) rejected with 400', resSpoofMime.status === 400, `Status: ${resSpoofMime.status}`);

    console.log('\n--- 2. Categorization Tamper Resistance Stress Tests ---');

    // 2.1 Category: امتحانات -> Auto-assigned priority "بسیار بالا" despite client requesting "پایین"
    const resCatExams = await httpRequest({
      method: 'POST',
      path: '/api/tickets',
      headers: { Authorization: `Bearer ${stdToken}` },
      body: { title: 'امتحان ریاضی', description: 'تست اولویت', category: 'امتحانات', priority: 'پایین' }
    });
    recordResult(
      'ST-PRIO-01',
      'Categorization Tamper',
      'Category "امتحانات" forces "بسیار بالا" ignoring client priority "پایین"',
      resCatExams.status === 201 && resCatExams.data.priority === 'بسیار بالا',
      `Status: ${resCatExams.status}, Priority: ${resCatExams.data?.priority}`
    );

    // 2.2 Category: برنامه و زمانبندی تحصیلی -> Auto-assigned priority "بالا" despite client requesting "پایین"
    const resCatSchedule = await httpRequest({
      method: 'POST',
      path: '/api/tickets',
      headers: { Authorization: `Bearer ${stdToken}` },
      body: { title: 'زمانبندی ترم', description: 'تست اولویت', category: 'برنامه و زمانبندی تحصیلی', priority: 'پایین' }
    });
    recordResult(
      'ST-PRIO-02',
      'Categorization Tamper',
      'Category "برنامه و زمانبندی تحصیلی" forces "بالا" ignoring client priority "پایین"',
      resCatSchedule.status === 201 && resCatSchedule.data.priority === 'بالا',
      `Status: ${resCatSchedule.status}, Priority: ${resCatSchedule.data?.priority}`
    );

    // 2.3 Category: امور تحصیلی -> Auto-assigned priority "متوسط" despite client requesting "بسیار بالا"
    const resCatEdu = await httpRequest({
      method: 'POST',
      path: '/api/tickets',
      headers: { Authorization: `Bearer ${stdToken}` },
      body: { title: 'تاییدیه تحصیلی', description: 'تست اولویت', category: 'امور تحصیلی', priority: 'بسیار بالا' }
    });
    recordResult(
      'ST-PRIO-03',
      'Categorization Tamper',
      'Category "امور تحصیلی" forces "متوسط" ignoring client priority "بسیار بالا"',
      resCatEdu.status === 201 && resCatEdu.data.priority === 'متوسط',
      `Status: ${resCatEdu.status}, Priority: ${resCatEdu.data?.priority}`
    );

    // 2.4 Category: سایر -> Auto-assigned priority "متوسط" despite client requesting "بسیار بالا"
    const resCatOther = await httpRequest({
      method: 'POST',
      path: '/api/tickets',
      headers: { Authorization: `Bearer ${stdToken}` },
      body: { title: 'پرسش عمومی', description: 'تست اولویت', category: 'سایر', priority: 'بسیار بالا' }
    });
    recordResult(
      'ST-PRIO-04',
      'Categorization Tamper',
      'Category "سایر" forces "متوسط" ignoring client priority "بسیار بالا"',
      resCatOther.status === 201 && resCatOther.data.priority === 'متوسط',
      `Status: ${resCatOther.status}, Priority: ${resCatOther.data?.priority}`
    );

    // 2.5 Category: شکایات و پیشنهادات -> Auto-assigned priority "پایین" despite client requesting "بسیار بالا"
    const resCatFeedback = await httpRequest({
      method: 'POST',
      path: '/api/tickets',
      headers: { Authorization: `Bearer ${stdToken}` },
      body: { title: 'انتقاد از بوفه', description: 'تست اولویت', category: 'شکایات و پیشنهادات', priority: 'بسیار بالا' }
    });
    recordResult(
      'ST-PRIO-05',
      'Categorization Tamper',
      'Category "شکایات و پیشنهادات" forces "پایین" ignoring client priority "بسیار بالا"',
      resCatFeedback.status === 201 && resCatFeedback.data.priority === 'پایین',
      `Status: ${resCatFeedback.status}, Priority: ${resCatFeedback.data?.priority}`
    );

    console.log('\n--- 3. Role RBAC Security Stress Tests ---');

    // 3.1 Student attempts GET /api/analytics/dashboard -> Expect 403 Forbidden
    const resStdDash = await httpRequest({
      method: 'GET',
      path: '/api/analytics/dashboard',
      headers: { Authorization: `Bearer ${stdToken}` }
    });
    recordResult('ST-RBAC-01', 'Role RBAC', 'Student GET /api/analytics/dashboard returns 403 Forbidden', resStdDash.status === 403, `Status: ${resStdDash.status}`);

    // 3.2 Student attempts GET /api/analytics/export -> Expect 403 Forbidden
    const resStdExport = await httpRequest({
      method: 'GET',
      path: '/api/analytics/export?format=csv',
      headers: { Authorization: `Bearer ${stdToken}` }
    });
    recordResult('ST-RBAC-02', 'Role RBAC', 'Student GET /api/analytics/export returns 403 Forbidden', resStdExport.status === 403, `Status: ${resStdExport.status}`);

    // 3.3 Student attempts PUT /api/tickets/:id/reassign -> Expect 403 Forbidden
    const targetTicketId = resCatExams.data.id;
    const resStdReassign = await httpRequest({
      method: 'PUT',
      path: `/api/tickets/${targetTicketId}/reassign`,
      headers: { Authorization: `Bearer ${stdToken}` },
      body: { specialist_id: 3 }
    });
    recordResult('ST-RBAC-03', 'Role RBAC', 'Student PUT /api/tickets/:id/reassign returns 403 Forbidden', resStdReassign.status === 403, `Status: ${resStdReassign.status}`);

    // 3.4 Specialist attempts PUT /api/tickets/:id/reassign -> Expect 403 Forbidden (Only SUPERVISOR & ADMIN allowed)
    const resSpecReassign = await httpRequest({
      method: 'PUT',
      path: `/api/tickets/${targetTicketId}/reassign`,
      headers: { Authorization: `Bearer ${specToken}` },
      body: { specialist_id: 3 }
    });
    recordResult('ST-RBAC-04', 'Role RBAC', 'Specialist PUT /api/tickets/:id/reassign returns 403 Forbidden', resSpecReassign.status === 403, `Status: ${resSpecReassign.status}`);

    // 3.5 Supervisor access to /api/analytics/dashboard -> Expect 200 OK
    const resSupDash = await httpRequest({
      method: 'GET',
      path: '/api/analytics/dashboard',
      headers: { Authorization: `Bearer ${supToken}` }
    });
    recordResult('ST-RBAC-05', 'Role RBAC', 'Supervisor GET /api/analytics/dashboard returns 200 OK', resSupDash.status === 200, `Status: ${resSupDash.status}`);

    // 3.6 Admin access to /api/tickets/:id/reassign -> Expect 200 OK
    const resAdminReassign = await httpRequest({
      method: 'PUT',
      path: `/api/tickets/${targetTicketId}/reassign`,
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { specialist_id: 3 }
    });
    recordResult('ST-RBAC-06', 'Role RBAC', 'Admin PUT /api/tickets/:id/reassign returns 200 OK', resAdminReassign.status === 200, `Status: ${resAdminReassign.status}`);

  } finally {
    server.close();
    await db.destroy();
  }

  console.log('\n================================================================');
  console.log(` ADVERSARIAL STRESS TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================\n');

  if (failed > 0) process.exit(1);
}

runAdversarialStressTests().catch(err => {
  console.error('Stress test run error:', err);
  process.exit(1);
});
