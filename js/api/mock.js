/* ============================================
   LensVault — Mock Data Handler
   Serves mock responses when no backend available
   ============================================ */

(async function loadProductData() {
  try {
    const res = await fetch('/data/products.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('Product catalogue unavailable');
    window.LensVaultProducts = await res.json();
    if (Storage.syncCatalogPrices(window.LensVaultProducts)) {
      if (typeof renderCartPage === 'function') renderCartPage();
      if (typeof renderCartDrawer === 'function') renderCartDrawer();
    }
  } catch {
    window.LensVaultProducts = [];
  }
})();

window.LensVaultMock = {
  async handle(url, options = {}) {
    const method = options.method || 'GET';
    await new Promise(r => setTimeout(r, 300));

    // Products list
    if (url.includes('/products') && method === 'GET' && !url.match(/\/products\/[^/]+$/)) {
      return this._getProducts(url);
    }

    // Product detail
    const productMatch = url.match(/\/products\/([^/]+)$/);
    if (productMatch) {
      const product = (window.LensVaultProducts || []).find(p => p.id === productMatch[1] || p.slug === productMatch[1]);
      if (product) return product;
      return { error: 'Product not found' };
    }

    // Auth
    if (url.includes('/auth/login')) {
      return { token: 'mock_jwt_token', user: { id: 1, email: 'demo@dannyarvex.com', name: 'Demo User' } };
    }
    if (url.includes('/auth/register')) {
      return { token: 'mock_jwt_token', user: { id: 1, email: 'new@dannyarvex.com', name: 'New User' } };
    }
    if (url.includes('/auth/me')) {
      return { id: 1, email: 'demo@dannyarvex.com', name: 'Demo User' };
    }

    // Cart
    if (url.includes('/cart') && method === 'GET') {
      return this._getCart();
    }
    if (url.includes('/cart/items') && method === 'POST') {
      return this._addToCart(JSON.parse(options.body));
    }
    if (url.match(/\/cart\/items\/[^/]+/) && method === 'DELETE') {
      return { success: true };
    }

    // Orders
    if (url.includes('/orders') && method === 'POST') {
      return { id: 'ORD-' + Date.now(), status: 'confirmed', ...JSON.parse(options.body) };
    }

    // Newsletter
    if (url.includes('/newsletter')) {
      return { success: true };
    }

    // Coupon
    if (url.includes('/coupons/validate')) {
      const body = JSON.parse(options.body);
      if (body.code === 'VAULT10') {
        return { valid: true, discount: 0.10, type: 'percentage' };
      }
      return { valid: false, message: 'Invalid coupon code' };
    }

    return { error: 'Not found' };
  },

  _getProducts(url) {
    const urlObj = new URL(url, window.location.origin);
    const params = urlObj.searchParams;
    let products = [...(window.LensVaultProducts || [])];

    const category = params.get('category');
    if (category) {
      products = products.filter(p => p.category === category);
    }

    const subcategory = params.get('subcategory');
    if (subcategory) {
      products = products.filter(p => p.subcategory === subcategory);
    }

    const sort = params.get('sort');
    if (sort === 'price-asc') products.sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') products.sort((a, b) => b.price - a.price);
    if (sort === 'rating') products.sort((a, b) => (b.rating || 0) - (a.rating || 0));

    const page = parseInt(params.get('page') || '1');
    const limit = parseInt(params.get('limit') || '24');
    const start = (page - 1) * limit;
    const items = products.slice(start, start + limit);

    return {
      products: items,
      total: products.length,
      page,
      totalPages: Math.ceil(products.length / limit),
    };
  },

  _getCart() {
    try {
      return JSON.parse(localStorage.getItem('lensvault_cart') || '{"items":[]}');
    } catch {
      return { items: [] };
    }
  },

  _addToCart(body) {
    let cart;
    try {
      cart = JSON.parse(localStorage.getItem('lensvault_cart') || '{"items":[]}');
    } catch {
      cart = { items: [] };
    }
    cart.items.push({ ...body, id: 'ci_' + Date.now() });
    localStorage.setItem('lensvault_cart', JSON.stringify(cart));
    return cart;
  },
};
