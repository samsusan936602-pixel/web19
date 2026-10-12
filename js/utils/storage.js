/* ============================================
   LensVault — LocalStorage Utilities
   ============================================ */

const Storage = {
  // Cart
  getCart() {
    try {
      return JSON.parse(localStorage.getItem('lensvault_cart') || '{"items":[],"coupon":null}');
    } catch {
      return { items: [], coupon: null };
    }
  },

  setCart(cart) {
    localStorage.setItem('lensvault_cart', JSON.stringify(cart));
    this._updateCartBadge();
  },

  syncCatalogPrices(products) {
    const prices = new Map(products.filter(p => Number.isFinite(p.price) && p.price > 0).map(p => [p.id, p.price]));
    const cart = this.getCart();
    let changed = false;
    for (const item of cart.items) {
      if (prices.has(item.productId) && item.price !== prices.get(item.productId)) {
        item.price = prices.get(item.productId);
        changed = true;
      }
    }
    if (changed) this.setCart(cart);
    return changed;
  },

  addToCart(product, quantity = 1, variants = {}) {
    variants = Object.assign(Object.fromEntries((product.variants || []).map(v => [v.name, v.options[0]])), variants);
    const cart = this.getCart();
    const existingIndex = cart.items.findIndex(
      item => item.productId === product.id &&
        JSON.stringify(item.variants) === JSON.stringify(variants)
    );

    if (existingIndex >= 0) {
      cart.items[existingIndex].quantity += quantity;
    } else {
      cart.items.push({
        id: 'ci_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        productId: product.id,
        name: product.name,
        price: product.price,
        image: product.images?.[0] || '',
        quantity,
        variants,
      });
    }

    this.setCart(cart);
    return cart;
  },

  updateCartItem(itemId, quantity) {
    const cart = this.getCart();
    const item = cart.items.find(i => i.id === itemId);
    if (item) {
      item.quantity = Math.max(0, quantity);
      if (item.quantity === 0) {
        cart.items = cart.items.filter(i => i.id !== itemId);
      }
    }
    this.setCart(cart);
    return cart;
  },

  removeFromCart(itemId) {
    const cart = this.getCart();
    cart.items = cart.items.filter(i => i.id !== itemId);
    this.setCart(cart);
    return cart;
  },

  clearCart() {
    localStorage.setItem('lensvault_cart', JSON.stringify({ items: [], coupon: null }));
    this._updateCartBadge();
  },

  applyCoupon(coupon) {
    const cart = this.getCart();
    cart.coupon = coupon;
    this.setCart(cart);
  },

  getCartCount() {
    const cart = this.getCart();
    return cart.items.reduce((sum, item) => sum + item.quantity, 0);
  },

  getCartTotal() {
    const cart = this.getCart();
    const subtotal = cart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    let discount = 0;
    if (cart.coupon) {
      if (cart.coupon.type === 'percentage') {
        discount = subtotal * cart.coupon.discount;
      } else {
        discount = cart.coupon.discount;
      }
    }
    return {
      subtotal,
      discount,
      total: subtotal - discount,
      shipping: subtotal > 75 ? 0 : 6.99,
      tax: 0,
    };
  },

  _updateCartBadge() {
    const count = this.getCartCount();
    document.querySelectorAll('.cart-badge').forEach(badge => {
      badge.textContent = count;
      badge.style.display = count > 0 ? 'flex' : 'none';
    });
  },

  // Wishlist
  getWishlist() {
    try {
      return JSON.parse(localStorage.getItem('lensvault_wishlist') || '[]');
    } catch {
      return [];
    }
  },

  toggleWishlist(productId) {
    const wishlist = this.getWishlist();
    const index = wishlist.indexOf(productId);
    if (index >= 0) {
      wishlist.splice(index, 1);
    } else {
      wishlist.push(productId);
    }
    localStorage.setItem('lensvault_wishlist', JSON.stringify(wishlist));
    return wishlist;
  },

  isInWishlist(productId) {
    return this.getWishlist().includes(productId);
  },

  // User
  getUser() {
    try {
      return JSON.parse(localStorage.getItem('lensvault_user') || 'null');
    } catch {
      return null;
    }
  },

  setUser(user) {
    localStorage.setItem('lensvault_user', JSON.stringify(user));
  },

  clearUser() {
    localStorage.removeItem('lensvault_user');
    localStorage.removeItem('lensvault_token');
  },

  // Recently viewed
  addRecentlyViewed(productId) {
    let recent = [];
    try {
      recent = JSON.parse(localStorage.getItem('lensvault_recent') || '[]');
    } catch {}
    recent = recent.filter(id => id !== productId);
    recent.unshift(productId);
    recent = recent.slice(0, 8);
    localStorage.setItem('lensvault_recent', JSON.stringify(recent));
  },
};
