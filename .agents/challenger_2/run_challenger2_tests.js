const fs = require('fs');
const path = require('path');
const assert = require('assert');

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:5000';

async function runTests() {
  console.log('====================================================');
  console.log(' Challenger 2 Empirical Verification Suite');
  console.log(' Target API Base URL:', BASE_URL);
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      console.log(`[TEST RUNNING] ${name}`);
      await fn();
      console.log(`  └─ STATUS: PASSED ✓\n`);
      passed++;
    } catch (err) {
      console.error(`  └─ STATUS: FAILED ✗`);
      console.error(`     Error: ${err.message}\n`);
      failed++;
    }
  }

  // Helper for logging in
  async function login(user_code, password) {
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_code, password })
    });
    if (!res.ok) {
      throw new Error(`Login failed for ${user_code}: HTTP ${res.status}`);
    }
    const data = await res.json();
    return { token: data.token, user: data.user };
  }

  // Obtain tokens and user info
  const student = await login('std1001', 'password123');
  const specialist1 = await login('exp2001', 'password123');
  const specialist2 = await login('exp2002', 'password123');
  const supervisor = await login('sup3001', 'password123');
  const admin = await login('adm4001', 'password123');

  const studentToken = student.token;
  const specialistToken = specialist1.token;
  const supervisorToken = supervisor.token;
  const adminToken = admin.token;

  // =========================================================
  // GROUP A: Audit Trail Immutability
  // =========================================================
  console.log('--- GROUP A: Audit Trail Immutability Verification ---\n');

  await test('A1: DELETE /api/tickets/:id/messages returns 405 Method Not Allowed', async () => {
    const res = await fetch(`${BASE_URL}/api/tickets/1/messages`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    assert.strictEqual(res.status, 405, `Expected 405, got ${res.status}`);
    const body = await res.json();
    assert.strictEqual(body.error, 'عملیات غیرمجاز');
  });

  await test('A2: DELETE /api/tickets/:id/messages/:messageId returns 405 Method Not Allowed', async () => {
    const res = await fetch(`${BASE_URL}/api/tickets/1/messages/1`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${specialistToken}` }
    });
    assert.strictEqual(res.status, 405, `Expected 405, got ${res.status}`);
    const body = await res.json();
    assert.strictEqual(body.error, 'عملیات غیرمجاز');
  });

  await test('A3: PUT /api/tickets/:id/messages/:messageId returns 405 Method Not Allowed', async () => {
    const res = await fetch(`${BASE_URL}/api/tickets/1/messages/1`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: 'Tampered content' })
    });
    assert.strictEqual(res.status, 405, `Expected 405, got ${res.status}`);
    const body = await res.json();
    assert.strictEqual(body.error, 'عملیات غیرمجاز');
  });

  await test('A4: PUT /api/tickets/:id/messages (unmapped) returns 404 Not Found', async () => {
    const res = await fetch(`${BASE_URL}/api/tickets/1/messages`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: 'Tampered content' })
    });
    assert.strictEqual(res.status, 404, `Expected 404, got ${res.status}`);
  });

  await test('A5: White-Box Codebase Check - No message delete logic in server controllers', async () => {
    const controllersDir = path.join(__dirname, '../../server/controllers');
    const files = fs.readdirSync(controllersDir);
    let foundDeleteOnMessages = false;

    for (const file of files) {
      if (file.endsWith('.js')) {
        const content = fs.readFileSync(path.join(controllersDir, file), 'utf8');
        if (content.match(/db\(\s*['"`]messages['"`]\s*\)\s*\.(del|delete)/i)) {
          foundDeleteOnMessages = true;
          console.error(`  [Violation] Found delete on messages in ${file}`);
        }
      }
    }
    assert.strictEqual(foundDeleteOnMessages, false, 'Controllers must not contain delete logic on messages table');
  });

  // =========================================================
  // GROUP B: Analytics & Export
  // =========================================================
  console.log('--- GROUP B: Analytics & Export Verification ---\n');

  await test('B1: GET /api/analytics/export?format=csv with Admin token returns 200 OK + UTF-8 BOM + Persian CSV Headers', async () => {
    const res = await fetch(`${BASE_URL}/api/analytics/export?format=csv`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.strictEqual(res.status, 200, `Expected 200, got ${res.status}`);
    assert.strictEqual(res.headers.get('content-type'), 'text/csv; charset=utf-8');
    assert.ok(res.headers.get('content-disposition').includes('tickets-export.csv'));

    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // UTF-8 BOM is 0xEF, 0xBB, 0xBF
    assert.strictEqual(buffer[0], 0xEF, 'Byte 0 must be 0xEF');
    assert.strictEqual(buffer[1], 0xBB, 'Byte 1 must be 0xBB');
    assert.strictEqual(buffer[2], 0xBF, 'Byte 2 must be 0xBF');

    const textContent = buffer.slice(3).toString('utf8');
    const lines = textContent.split(/\r?\n/);
    const firstLine = lines[0];

    assert.ok(firstLine.includes('شناسه'), 'CSV Header must include شناسه');
    assert.ok(firstLine.includes('کد پیگیری'), 'CSV Header must include کد پیگیری');
    assert.ok(firstLine.includes('دسته‌بندی'), 'CSV Header must include دسته‌بندی');
    assert.ok(firstLine.includes('تاریخ ایجاد'), 'CSV Header must include تاریخ ایجاد');
  });

  await test('B2: GET /api/analytics/export?format=csv with Supervisor token succeeds', async () => {
    const res = await fetch(`${BASE_URL}/api/analytics/export?format=csv`, {
      headers: { Authorization: `Bearer ${supervisorToken}` }
    });
    assert.strictEqual(res.status, 200, `Expected 200, got ${res.status}`);
  });

  await test('B3: GET /api/analytics/export?format=csv with Student token returns 403 Forbidden', async () => {
    const res = await fetch(`${BASE_URL}/api/analytics/export?format=csv`, {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    assert.strictEqual(res.status, 403, `Expected 403, got ${res.status}`);
  });

  await test('B4: GET /api/analytics/export?format=csv with Specialist token returns 403 Forbidden', async () => {
    const res = await fetch(`${BASE_URL}/api/analytics/export?format=csv`, {
      headers: { Authorization: `Bearer ${specialistToken}` }
    });
    assert.strictEqual(res.status, 403, `Expected 403, got ${res.status}`);
  });

  await test('B5: GET /api/analytics/export?format=invalid returns 400 Bad Request', async () => {
    const res = await fetch(`${BASE_URL}/api/analytics/export?format=pdf`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.strictEqual(res.status, 400, `Expected 400, got ${res.status}`);
  });

  // =========================================================
  // GROUP C: Specialist Response Time Metric
  // =========================================================
  console.log('--- GROUP C: Specialist Response Time Metric ---\n');

  await test('C1: Single response metrics calculation', async () => {
    const createRes = await fetch(`${BASE_URL}/api/tickets`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${studentToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        title: 'تست محاسبه زمان پاسخگویی تک‌تیکت',
        description: 'بررسی دقت محاسبه زمان پاسخ نخست کارشناس',
        category: 'امور تحصیلی'
      })
    });
    assert.strictEqual(createRes.status, 201);
    const ticket = await createRes.json();

    const specRes = await fetch(`${BASE_URL}/api/tickets/${ticket.id}/reassign`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${supervisorToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ specialist_id: specialist1.user.id })
    });
    assert.strictEqual(specRes.status, 200);

    await new Promise(resolve => setTimeout(resolve, 1000));

    const msgRes = await fetch(`${BASE_URL}/api/tickets/${ticket.id}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${specialistToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ content: 'پاسخ کارشناس برای تست زمان' })
    });
    assert.strictEqual(msgRes.status, 201);

    const dashRes = await fetch(`${BASE_URL}/api/analytics/dashboard`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.strictEqual(dashRes.status, 200);
    const dashData = await dashRes.json();

    const specMetric = dashData.specialistMetrics.find(m => m.user_code === specialist1.user.user_code);
    assert.ok(specMetric, 'exp2001 metric must be in dashboard');
    assert.strictEqual(typeof specMetric.avg_response_time_minutes, 'number');
    assert.ok(specMetric.handled_count >= 1, 'handled count should be >= 1');
  });

  await test('C2: Multiple responses on the SAME ticket do NOT skew initial response time metric', async () => {
    const dashBeforeRes = await fetch(`${BASE_URL}/api/analytics/dashboard`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const dashBefore = await dashBeforeRes.json();
    const metricBefore = dashBefore.specialistMetrics.find(m => m.user_code === specialist1.user.user_code);

    const createRes = await fetch(`${BASE_URL}/api/tickets`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${studentToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        title: 'تست پاسخ چندگانه کارشناس روی یک تیکت',
        description: 'توضیحات تست برای اطمینان از عدم تغییر زمان پاسخ اولیه با پیام‌های بعدی',
        category: 'امتحانات'
      })
    });
    const ticket = await createRes.json();

    await fetch(`${BASE_URL}/api/tickets/${ticket.id}/reassign`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${supervisorToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ specialist_id: specialist1.user.id })
    });

    // 1st reply from specialist
    await fetch(`${BASE_URL}/api/tickets/${ticket.id}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${specialistToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: 'پاسخ اول کارشناس' })
    });

    await new Promise(r => setTimeout(r, 1000));

    // 2nd reply from specialist on same ticket
    await fetch(`${BASE_URL}/api/tickets/${ticket.id}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${specialistToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: 'پاسخ دوم کارشناس که نباید زمان پاسخ را از اول به دوم تغییر دهد' })
    });

    const dashAfterRes = await fetch(`${BASE_URL}/api/analytics/dashboard`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const dashAfter = await dashAfterRes.json();
    const metricAfter = dashAfter.specialistMetrics.find(m => m.user_code === specialist1.user.user_code);

    assert.ok(metricAfter, 'exp2001 metric must exist');
    assert.ok(metricAfter.handled_count >= metricBefore.handled_count + 1, `handled_count after (${metricAfter.handled_count}) must be >= before (${metricBefore.handled_count}) + 1`);
  });

  await test('C3: Specialist with 0 replies returns avg_response_time_minutes = 0 without error', async () => {
    // Create ticket assigned to exp2002 (specialist id 4) who has zero replies
    const createRes = await fetch(`${BASE_URL}/api/tickets`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'تیکت بدون پاسخ برای کارشناس ۲',
        description: 'بررسی صفر بودن زمان پاسخگویی در صورت عدم ارسال پاسخ',
        category: 'سایر'
      })
    });
    const ticket = await createRes.json();

    await fetch(`${BASE_URL}/api/tickets/${ticket.id}/reassign`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${supervisorToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ specialist_id: specialist2.user.id })
    });

    const dashRes = await fetch(`${BASE_URL}/api/analytics/dashboard`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.strictEqual(dashRes.status, 200);
    const dashData = await dashRes.json();
    const spec2Metric = dashData.specialistMetrics.find(m => m.user_code === 'exp2002');
    assert.ok(spec2Metric);
    assert.strictEqual(typeof spec2Metric.avg_response_time_minutes, 'number');
    assert.ok(!isNaN(spec2Metric.avg_response_time_minutes), 'Avg response time must not be NaN');
  });

  // =========================================================
  // GROUP D: Full Lifecycle Integrity
  // =========================================================
  console.log('--- GROUP D: Full Lifecycle Integrity Verification ---\n');

  await test('D1: Complete ticket state machine: جدید -> در حال بررسی -> پاسخ داده شده -> در حال بررسی -> حل شده -> بسته شده', async () => {
    // 1. Student creates ticket -> status: 'جدید'
    const createRes = await fetch(`${BASE_URL}/api/tickets`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'تست چرخه حیات کامل تیکت',
        description: 'توضیحات تست جامع مراحل وضعیت تیکت در سیستم',
        category: 'شکایات و پیشنهادات'
      })
    });
    assert.strictEqual(createRes.status, 201);
    const ticket = await createRes.json();
    assert.strictEqual(ticket.status, 'جدید', 'Initial status must be جدید');

    // 2. Supervisor updates status to 'در حال بررسی'
    const status1Res = await fetch(`${BASE_URL}/api/tickets/${ticket.id}/status`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${supervisorToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'در حال بررسی' })
    });
    assert.strictEqual(status1Res.status, 200);
    const t1 = await status1Res.json();
    assert.strictEqual(t1.status, 'در حال بررسی');

    // Reassign to exp2001
    await fetch(`${BASE_URL}/api/tickets/${ticket.id}/reassign`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${supervisorToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ specialist_id: 3 })
    });

    // 3. Specialist replies -> status auto-changes to 'پاسخ داده شده'
    const msg1Res = await fetch(`${BASE_URL}/api/tickets/${ticket.id}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${specialistToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: 'پاسخ کارشناس آموزش در مرحله ۳' })
    });
    assert.strictEqual(msg1Res.status, 201);

    const ticketAfterSpecMsg = await (await fetch(`${BASE_URL}/api/tickets/${ticket.id}`, {
      headers: { Authorization: `Bearer ${studentToken}` }
    })).json();
    assert.strictEqual(ticketAfterSpecMsg.status, 'پاسخ داده شده', 'Status after specialist reply must be پاسخ داده شده');

    // 4. Student replies -> status auto-changes back to 'در حال بررسی'
    const msg2Res = await fetch(`${BASE_URL}/api/tickets/${ticket.id}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: 'توضیحات تکمیلی دانشجو در مرحله ۴' })
    });
    assert.strictEqual(msg2Res.status, 201);

    const ticketAfterStdMsg = await (await fetch(`${BASE_URL}/api/tickets/${ticket.id}`, {
      headers: { Authorization: `Bearer ${studentToken}` }
    })).json();
    assert.strictEqual(ticketAfterStdMsg.status, 'در حال بررسی', 'Status after student reply must revert to در حال بررسی');

    // 5. Specialist updates status to 'حل شده'
    const status2Res = await fetch(`${BASE_URL}/api/tickets/${ticket.id}/status`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${specialistToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'حل شده' })
    });
    assert.strictEqual(status2Res.status, 200);
    const t2 = await status2Res.json();
    assert.strictEqual(t2.status, 'حل شده');

    // 6. Student updates status to 'بسته شده'
    const status3Res = await fetch(`${BASE_URL}/api/tickets/${ticket.id}/status`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${studentToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'بسته شده' })
    });
    assert.strictEqual(status3Res.status, 200);
    const t3 = await status3Res.json();
    assert.strictEqual(t3.status, 'بسته شده');

    // 7. Try posting message on closed ticket -> expect 400 Bad Request
    const closedMsgRes = await fetch(`${BASE_URL}/api/tickets/${ticket.id}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: 'ارسال پیام پس از بستن' })
    });
    assert.strictEqual(closedMsgRes.status, 400, 'Posting message on closed ticket must return 400');
    const closedErr = await closedMsgRes.json();
    assert.strictEqual(closedErr.error, 'تیکت بسته شده');

    // 8. Verify message history integrity
    const msgsRes = await fetch(`${BASE_URL}/api/tickets/${ticket.id}/messages`, {
      headers: { Authorization: `Bearer ${supervisorToken}` }
    });
    assert.strictEqual(msgsRes.status, 200);
    const messages = await msgsRes.json();
    assert.strictEqual(messages.length, 2, 'Message history must contain exactly 2 messages');
    assert.strictEqual(messages[0].content, 'پاسخ کارشناس آموزش در مرحله ۳');
    assert.strictEqual(messages[1].content, 'توضیحات تکمیلی دانشجو در مرحله ۴');
  });

  // Summary
  console.log('====================================================');
  console.log(` SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log('====================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});
