/* ============================================
   LensVault — API Endpoint Definitions
   Change baseURL when backend is ready
   ============================================ */

const API_BASE_URL = window.LENSVAULT_CONFIG?.apiBaseUrl || '/api';

const ENDPOINTS = {
  // Products
  products: `${API_BASE_URL}/products`,
  product: (id) => `${API_BASE_URL}/products/${id}`,
  productReviews: (id) => `${API_BASE_URL}/products/${id}/reviews`,

  // Auth
  register: `${API_BASE_URL}/auth/register`,
  login: `${API_BASE_URL}/auth/login`,
  logout: `${API_BASE_URL}/auth/logout`,
  me: `${API_BASE_URL}/auth/me`,
  refreshToken: `${API_BASE_URL}/auth/refresh`,

  // Cart
  cart: `${API_BASE_URL}/cart`,
  cartAdd: `${API_BASE_URL}/cart/items`,
  cartItem: (id) => `${API_BASE_URL}/cart/items/${id}`,
  cartClear: `${API_BASE_URL}/cart/clear`,

  // Orders
  orders: `${API_BASE_URL}/orders`,
  order: (id) => `${API_BASE_URL}/orders/${id}`,

  // Coupons
  validateCoupon: `${API_BASE_URL}/coupons/validate`,

  // Newsletter
  newsletter: `${API_BASE_URL}/newsletter`,

  // Contact
  contact: `${API_BASE_URL}/contact`,

  // Reviews
  reviewAdd: (productId) => `${API_BASE_URL}/products/${productId}/reviews`,
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ENDPOINTS, API_BASE_URL };
}
