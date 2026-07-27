/**
 * HTTP REST API Client Helper for University Web Ticketing System E2E Tests.
 * Uses native Node 24 fetch and FormData APIs.
 */

const config = require('../config');

class ApiClient {
  constructor(baseUrl = config.baseUrl) {
    this.baseUrl = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
    this.tokens = {};
  }

  /**
   * Helper to perform HTTP request
   */
  async request(method, path, options = {}) {
    const url = `${this.baseUrl}${path.startsWith('/') ? path : '/' + path}`;
    const headers = { ...options.headers };

    if (options.token) {
      headers['Authorization'] = `Bearer ${options.token}`;
    }

    let body = options.body;
    if (body && typeof body === 'object' && !(body instanceof FormData) && !Buffer.isBuffer(body)) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(body);
    }

    try {
      const response = await fetch(url, {
        method,
        headers,
        body,
        signal: AbortSignal.timeout(config.timeoutMs)
      });

      const contentType = response.headers.get('content-type') || '';
      let data = null;

      if (contentType.includes('application/json')) {
        data = await response.json().catch(() => null);
      } else if (contentType.includes('text/') || contentType.includes('csv')) {
        data = await response.text();
      } else {
        const buffer = await response.arrayBuffer();
        data = Buffer.from(buffer);
      }

      return {
        status: response.status,
        ok: response.ok,
        headers: Object.fromEntries(response.headers.entries()),
        data,
        contentType
      };
    } catch (err) {
      return {
        status: 0,
        ok: false,
        headers: {},
        data: null,
        error: err.message,
        isConnectionError: err.code === 'ECONNREFUSED' || err.name === 'TypeError' || err.message.includes('fetch failed')
      };
    }
  }

  /**
   * SSO Login helper
   */
  async login(user_code, password) {
    const res = await this.request('POST', '/api/auth/login', {
      body: { user_code, password }
    });
    if (res.ok && res.data && res.data.token) {
      this.tokens[user_code] = res.data.token;
    }
    return res;
  }

  /**
   * Authenticated GET request
   */
  async get(path, token) {
    return this.request('GET', path, { token });
  }

  /**
   * Authenticated JSON POST request
   */
  async post(path, body, token) {
    return this.request('POST', path, { body, token });
  }

  /**
   * Multipart Form-Data POST (for ticket / message attachments)
   */
  async postMultipart(path, fields, fileInfo, token) {
    const formData = new FormData();
    
    // Add text fields
    if (fields) {
      for (const [key, value] of Object.entries(fields)) {
        if (value !== undefined && value !== null) {
          formData.append(key, String(value));
        }
      }
    }

    // Add file if provided
    if (fileInfo && fileInfo.buffer) {
      const blob = new Blob([fileInfo.buffer], { type: fileInfo.mimeType || 'application/octet-stream' });
      formData.append('attachment', blob, fileInfo.filename || 'attachment.png');
    }

    return this.request('POST', path, {
      body: formData,
      token
    });
  }

  /**
   * Authenticated JSON PUT request
   */
  async put(path, body, token) {
    return this.request('PUT', path, { body, token });
  }

  /**
   * Authenticated DELETE request
   */
  async delete(path, token) {
    return this.request('DELETE', path, { token });
  }

  /**
   * Check health / connection to backend
   */
  async checkHealth() {
    try {
      const res = await this.request('GET', '/api/auth/login'); // Or root health check
      // If server responds with any HTTP status code, connection is working
      return !res.isConnectionError;
    } catch {
      return false;
    }
  }
}

module.exports = ApiClient;
