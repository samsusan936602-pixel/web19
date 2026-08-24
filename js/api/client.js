/* ============================================
   LensVault — API Client (fetch wrapper)
   ============================================ */

class ApiClient {
  constructor() {
    this.baseURL = window.LENSVAULT_CONFIG?.apiBaseUrl || '/api';
    this.token = this.getStoredToken();
  }

  getStoredToken() {
    try {
      return localStorage.getItem('lensvault_token') || null;
    } catch {
      return null;
    }
  }

  setToken(token) {
    this.token = token;
    try {
      if (token) localStorage.setItem('lensvault_token', token);
      else localStorage.removeItem('lensvault_token');
    } catch {}
  }

  async request(url, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    try {
      const response = await fetch(url, { ...options, headers });

      if (response.status === 401) {
        this.setToken(null);
        window.dispatchEvent(new CustomEvent('auth:logout'));
      }

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.message || `HTTP ${response.status}`);
      }

      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        return await response.json();
      }
      return await response.text();
    } catch (err) {
      // Fall back to mock data if available
      if (window.LensVaultMock) {
        return window.LensVaultMock.handle(url, options);
      }
      throw err;
    }
  }

  get(url) {
    return this.request(url, { method: 'GET' });
  }

  post(url, data) {
    return this.request(url, { method: 'POST', body: JSON.stringify(data) });
  }

  put(url, data) {
    return this.request(url, { method: 'PUT', body: JSON.stringify(data) });
  }

  delete(url) {
    return this.request(url, { method: 'DELETE' });
  }
}

const apiClient = new ApiClient();
