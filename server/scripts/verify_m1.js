const http = require('http');
const db = require('../config/db');
const { initializeSchema } = require('../models/schema');
const { seedDatabase } = require('../seed/seed');
const app = require('../index');

async function runTests() {
  console.log('====================================================');
  console.log('       MILESTONE 1 AUTOMATED VERIFICATION SUITE');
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

  // 1. Verify DB Schema Tables
  console.log('--- 1. Testing Database Schema Tables ---');
  await initializeSchema();
  
  const tables = ['users', 'tickets', 'messages', 'notifications'];
  for (const table of tables) {
    const exists = await db.schema.hasTable(table);
    assert(exists, `Table '${table}' exists in database schema`);
  }

  // Verify column compatibility on users table
  const userCols = await db('users').columnInfo();
  assert(userCols.id && userCols.user_code && userCols.name && userCols.role && userCols.password_hash && userCols.created_at,
    'Users table contains PostgreSQL-compatible required columns (id, user_code, name, role, password_hash, created_at)');

  // 2. Verify Database Seeding
  console.log('\n--- 2. Testing Database Seeding & SSO Demo Users ---');
  await seedDatabase();

  const expectedUsers = [
    { code: 'std1001', role: 'STUDENT', name: 'دانشجو احمدی' },
    { code: 'exp2001', role: 'SPECIALIST', name: 'کارشناس رضایی' },
    { code: 'exp2002', role: 'SPECIALIST', name: 'کارشناس محمدی' },
    { code: 'sup3001', role: 'SUPERVISOR', name: 'سرپرست حسینی' },
    { code: 'adm4001', role: 'ADMIN', name: 'مدیر سیستم' }
  ];

  for (const u of expectedUsers) {
    const userInDb = await db('users').where({ user_code: u.code }).first();
    assert(userInDb && userInDb.role === u.role && userInDb.name === u.name,
      `Demo user '${u.code}' exists with role '${u.role}' and name '${u.name}'`);
  }

  // 3. Testing Express HTTP Endpoints & Auth Routes
  console.log('\n--- 3. Testing HTTP Server Auth Routes ---');
  const server = app.listen(0);
  const port = server.address().port;

  function httpRequest({ method, path, headers = {}, body = null }) {
    return new Promise((resolve, reject) => {
      const payload = body ? JSON.stringify(body) : null;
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
        let responseData = '';
        res.on('data', chunk => responseData += chunk);
        res.on('end', () => {
          let parsed;
          try {
            parsed = JSON.parse(responseData);
          } catch (e) {
            parsed = responseData;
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

  try {
    // Health check
    const healthRes = await httpRequest({ method: 'GET', path: '/api/health' });
    assert(healthRes.status === 200 && healthRes.data.status === 'ok', 'GET /api/health returns HTTP 200 OK');

    // Test Login for each user role
    const tokens = {};
    for (const u of expectedUsers) {
      const loginRes = await httpRequest({
        method: 'POST',
        path: '/api/auth/login',
        body: { user_code: u.code, password: 'password123' }
      });

      const isSuccessful = loginRes.status === 200 && loginRes.data.token && loginRes.data.user.role === u.role;
      assert(isSuccessful, `POST /api/auth/login successful for ${u.code} (${u.role}), returns JWT token & user object`);
      if (loginRes.data.token) {
        tokens[u.code] = loginRes.data.token;
      }
    }

    // Invalid credentials
    const badPassRes = await httpRequest({
      method: 'POST',
      path: '/api/auth/login',
      body: { user_code: 'std1001', password: 'wrongpassword' }
    });
    assert(badPassRes.status === 401, 'POST /api/auth/login with wrong password returns 401 Unauthorized');

    const badUserRes = await httpRequest({
      method: 'POST',
      path: '/api/auth/login',
      body: { user_code: 'nonexistent', password: 'password123' }
    });
    assert(badUserRes.status === 401, 'POST /api/auth/login with non-existent user returns 401 Unauthorized');

    // Missing fields
    const missingRes = await httpRequest({
      method: 'POST',
      path: '/api/auth/login',
      body: { user_code: 'std1001' }
    });
    assert(missingRes.status === 400, 'POST /api/auth/login missing password returns 400 Bad Request');

    // Test GET /api/auth/me
    console.log('\n--- 4. Testing Auth Middleware & /api/auth/me ---');
    const meRes = await httpRequest({
      method: 'GET',
      path: '/api/auth/me',
      headers: { Authorization: `Bearer ${tokens['std1001']}` }
    });
    assert(meRes.status === 200 && meRes.data.user.user_code === 'std1001',
      'GET /api/auth/me with valid Bearer token returns 200 with user payload');

    const noTokenRes = await httpRequest({
      method: 'GET',
      path: '/api/auth/me'
    });
    assert(noTokenRes.status === 401, 'GET /api/auth/me without token returns 401 Unauthorized');

    const invalidTokenRes = await httpRequest({
      method: 'GET',
      path: '/api/auth/me',
      headers: { Authorization: 'Bearer invalid.jwt.token' }
    });
    assert(invalidTokenRes.status === 401, 'GET /api/auth/me with invalid token returns 401 Unauthorized');

    // 5. Test Role Guard Middleware
    console.log('\n--- 5. Testing Role Authorization Guard Middleware ---');
    const { authenticateToken, requireRole } = require('../middleware/auth');
    
    // Add temporary test routes on app for role verification
    app.get('/test/student-only', authenticateToken, requireRole(['STUDENT']), (req, res) => res.json({ ok: true }));
    app.get('/test/admin-only', authenticateToken, requireRole(['ADMIN']), (req, res) => res.json({ ok: true }));

    const studentAccessStudent = await httpRequest({
      method: 'GET',
      path: '/test/student-only',
      headers: { Authorization: `Bearer ${tokens['std1001']}` }
    });
    assert(studentAccessStudent.status === 200, 'Student token accessing STUDENT-allowed endpoint returns 200');

    const studentAccessAdmin = await httpRequest({
      method: 'GET',
      path: '/test/admin-only',
      headers: { Authorization: `Bearer ${tokens['std1001']}` }
    });
    assert(studentAccessAdmin.status === 403, 'Student token accessing ADMIN-only endpoint returns 403 Forbidden');

    const adminAccessAdmin = await httpRequest({
      method: 'GET',
      path: '/test/admin-only',
      headers: { Authorization: `Bearer ${tokens['adm4001']}` }
    });
    assert(adminAccessAdmin.status === 200, 'Admin token accessing ADMIN-only endpoint returns 200 OK');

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
