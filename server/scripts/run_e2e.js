const { spawn } = require('child_process');
const http = require('http');

const PORT = process.env.PORT || 5000;
const SERVER_URL = `http://127.0.0.1:${PORT}`;

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await new Promise((resolve, reject) => {
        const req = http.get(`${url}/api/health`, (res) => {
          resolve(res.statusCode);
        });
        req.on('error', reject);
        req.end();
      });
      if (res === 200) return true;
    } catch {
      // retry
    }
    await new Promise(r => setTimeout(r, 300));
  }
  return false;
}

async function main() {
  console.log(`[E2E Runner] Starting server on ${SERVER_URL}...`);
  const serverProcess = spawn('node', ['server/index.js'], {
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'inherit'
  });

  try {
    const ready = await waitForServer(SERVER_URL);
    if (!ready) {
      console.error('[E2E Runner] Server failed to start in time');
      process.exit(1);
    }
    console.log('[E2E Runner] Server ready. Running tests/run-all-tests.js...');

    const testProcess = spawn('node', ['tests/run-all-tests.js', `--url=${SERVER_URL}`], {
      stdio: 'inherit'
    });

    const exitCode = await new Promise((resolve) => {
      testProcess.on('exit', (code) => resolve(code));
    });

    console.log(`[E2E Runner] Test runner finished with exit code ${exitCode}`);
    serverProcess.kill('SIGTERM');
    process.exit(exitCode || 0);
  } catch (err) {
    console.error('[E2E Runner] Error running tests:', err);
    serverProcess.kill('SIGTERM');
    process.exit(1);
  }
}

main();
