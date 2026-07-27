#!/usr/bin/env node

/**
 * Main Standalone Test Runner for University Web Ticketing System E2E Test Suite
 * Executed via: node tests/run-all-tests.js [--url=http://localhost:5000]
 */

const ApiClient = require('./helpers/api-client');
const { runTestSuite } = require('./helpers/test-runner-core');

// Load Test Specifications into Registry
require('./tier1_feature_coverage/tier1.test');
require('./tier2_boundary_edge/tier2.test');
require('./tier3_pairwise_integration/cross_feature_integration.test');
require('./tier4_real_world_scenarios/full_system_scenarios.test');

async function main() {
  const client = new ApiClient();
  try {
    const result = await runTestSuite(client);
    if (!result.success) {
      process.exit(1);
    }
  } catch (err) {
    console.error('[!] Fatal error in E2E test runner execution:', err);
    process.exit(1);
  }
}

main();
