/**
 * Test Utilities and Assertion Helpers for E2E Tests
 */

const assert = require('node:assert');

/**
 * Generate binary buffer for test attachments
 */
function createDummyBuffer(sizeInBytes, headerType = 'png') {
  const buf = Buffer.alloc(sizeInBytes);
  if (headerType === 'png') {
    // Standard PNG magic bytes: \x89PNG\r\n\x1a\n
    const pngMagic = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
    pngMagic.copy(buf, 0);
  } else if (headerType === 'jpg') {
    // JPEG magic bytes: \xFF\xD8\xFF
    const jpgMagic = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0]);
    jpgMagic.copy(buf, 0);
  } else if (headerType === 'exe') {
    // Executable magic bytes: MZ
    const exeMagic = Buffer.from([0x4D, 0x5A]);
    exeMagic.copy(buf, 0);
  } else {
    // Plain text / random bytes
    buf.write('TEST_NON_IMAGE_DATA_CONTENT', 0);
  }
  return buf;
}

/**
 * Custom Assertion Suite
 */
class TestAssert {
  static equals(actual, expected, message) {
    assert.strictEqual(actual, expected, message || `Expected ${expected}, got ${actual}`);
  }

  static isTrue(value, message) {
    assert.strictEqual(Boolean(value), true, message || `Expected truthy value, got ${value}`);
  }

  static isFalse(value, message) {
    assert.strictEqual(Boolean(value), false, message || `Expected falsy value, got ${value}`);
  }

  static isNotNull(value, message) {
    assert.notStrictEqual(value, null, message || 'Expected non-null value');
    assert.notStrictEqual(value, undefined, message || 'Expected defined value');
  }

  static includes(haystack, needle, message) {
    if (typeof haystack === 'string') {
      assert.ok(haystack.includes(needle), message || `Expected "${haystack}" to include "${needle}"`);
    } else if (Array.isArray(haystack)) {
      assert.ok(haystack.includes(needle), message || `Expected array to include element`);
    } else {
      assert.fail(`Invalid haystack type for includes assertion`);
    }
  }

  static isArray(value, message) {
    assert.ok(Array.isArray(value), message || `Expected Array, got ${typeof value}`);
  }

  static status(res, expectedStatus, message) {
    assert.strictEqual(
      res.status,
      expectedStatus,
      message || `HTTP Status mismatch! Expected ${expectedStatus}, received ${res.status}. Error body: ${JSON.stringify(res.data)}`
    );
  }

  static isOneOf(actual, expectedList, message) {
    assert.ok(
      expectedList.includes(actual),
      message || `Expected value in [${expectedList.join(', ')}], got ${actual}`
    );
  }
}

module.exports = {
  createDummyBuffer,
  TestAssert
};
