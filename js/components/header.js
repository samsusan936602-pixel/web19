/* ============================================
   LensVault — Header Component
   ============================================ */

function renderHeader(activePage) {
  activePage = activePage || '';
  var headerHTML = '<div class="scroll-progress"></div>' +
    '<header class="site-header"><div class="container"><div class="header-inner">' +
    '<a href="index.html" class="logo">Lens<span>Vault</span></a>' +
    '<nav class="nav-links">' +
    '<a href="index.html" class="' + (activePage === 'home' ? 'active' : '') + '">Home</a>' +
    '<a href="shop.html" class="' + (activePage === 'shop' ? 'active' : '') + '">Shop</a>' +
    '<a href="shop.html?category=camera-organization" class="' + (activePage === 'organization' ? 'active' : '') + '">Organization</a>' +
    '<a href="shop.html?category=photo-studio" class="' + (activePage === 'studio' ? 'active' : '') + '">Studio</a>' +
    '<a href="shop.html?category=travel-photography" class="' + (activePage === 'travel' ? 'active' : '') + '">Travel</a>' +
    '<a href="about.html" class="' + (activePage === 'about' ? 'active' : '') + '">About</a>' +
    '</nav>' +
    '<div class="header-actions">' +
    '<button class="icon-btn" data-handler-click="openSearch()" aria-label="Search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg></button>' +
    '<a href="login.html" class="icon-btn" aria-label="Account"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></a>' +
    '<button class="icon-btn" data-handler-click="openCartDrawer()" aria-label="Cart" data-style-key="898c1886231c"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/></svg><span class="cart-badge" data-style-key="d0466aa33fa8">0</span></button>' +
    '<button class="menu-toggle" data-handler-click="toggleMobileMenu()" aria-label="Menu"><span></span><span></span><span></span></button>' +
    '</div></div></div></header>' +
    '<div class="mobile-menu" id="mobileMenu" data-style-key="63dc98e76179">' +
    '<a href="index.html" data-style-key="ee68b643ff7a">Home</a><a href="shop.html" data-style-key="ee68b643ff7a">Shop</a>' +
    '<a href="shop.html?category=camera-organization" data-style-key="ee68b643ff7a">Organization</a>' +
    '<a href="shop.html?category=photo-studio" data-style-key="ee68b643ff7a">Studio</a>' +
    '<a href="shop.html?category=travel-photography" data-style-key="ee68b643ff7a">Travel</a>' +
    '<a href="about.html" data-style-key="ee68b643ff7a">About</a><a href="contact.html" data-style-key="ee68b643ff7a">Contact</a>' +
    '<hr data-style-key="d90da10a67a4">' +
    '<a href="login.html" data-style-key="ee68b643ff7a">Login</a><a href="register.html" data-style-key="ee68b643ff7a">Register</a></div>' +
    '<div class="search-modal" id="searchModal"><div class="search-modal-inner"><div class="search-input-wrap">' +
    '<svg data-style-key="dedfb6f2f2d1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>' +
    '<input type="text" class="search-input" placeholder="Search products..." id="searchInput" data-handler-input="handleSearch(this.value)">' +
    '<button data-handler-click="closeSearch()" data-style-key="b97a39bb8d1c">&times;</button>' +
    '</div><div id="searchResults" data-style-key="b797c03eeb57"></div></div></div>' +
    '<div class="cart-drawer" id="cartDrawer"><div class="cart-drawer-header"><h3>Your Cart</h3>' +
    '<button class="icon-btn" data-handler-click="closeCartDrawer()" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div>' +
    '<div class="cart-drawer-body" id="cartDrawerBody"></div>' +
    '<div class="cart-drawer-footer" id="cartDrawerFooter" data-style-key="d0466aa33fa8"><div class="cart-summary">' +
    '<div class="cart-summary-row"><span>Subtotal</span><span id="drawerSubtotal" class="price">$0.00</span></div>' +
    '<div class="cart-summary-row"><span>Shipping</span><span id="drawerShipping">Free</span></div>' +
    '<div class="cart-summary-row total"><span>Total</span><span id="drawerTotal" class="price">$0.00</span></div></div>' +
    '<a href="cart.html" class="btn btn-secondary btn-block" data-style-key="b793b2af142c">View Cart</a>' +
    '<a href="checkout.html?v=20260928-live" class="btn btn-primary btn-block">Checkout</a></div></div>' +
    '<div class="overlay" id="overlay" data-handler-click="closeAll()"></div><div class="toast-container"></div>';

  document.body.insertAdjacentHTML('afterbegin', headerHTML);
  renderCartDrawer();
}

function toggleMobileMenu() {
  var menu = document.getElementById('mobileMenu');
  var overlay = document.getElementById('overlay');
  var toggle = document.querySelector('.menu-toggle');
  if (menu.style.right === '0px') { menu.style.right = '-100%'; overlay.classList.remove('active'); toggle.classList.remove('active'); }
  else { menu.style.right = '0'; overlay.classList.add('active'); toggle.classList.add('active'); }
}

function openSearch() {
  document.getElementById('searchModal').classList.add('open');
  document.getElementById('overlay').classList.add('active');
  setTimeout(function() { document.getElementById('searchInput').focus(); }, 300);
}

function closeSearch() {
  document.getElementById('searchModal').classList.remove('open');
  document.getElementById('overlay').classList.remove('active');
}

function openCartDrawer() {
  renderCartDrawer();
  document.getElementById('cartDrawer').classList.add('open');
  document.getElementById('overlay').classList.add('active');
}

function closeCartDrawer() {
  document.getElementById('cartDrawer').classList.remove('open');
  document.getElementById('overlay').classList.remove('active');
}

function closeAll() {
  closeSearch(); closeCartDrawer();
  var menu = document.getElementById('mobileMenu'); if (menu) menu.style.right = '-100%';
  var toggle = document.querySelector('.menu-toggle'); if (toggle) toggle.classList.remove('active');
  document.getElementById('overlay').classList.remove('active');
}

function renderCartDrawer() {
  var cart = Storage.getCart();
  var body = document.getElementById('cartDrawerBody');
  var footer = document.getElementById('cartDrawerFooter');
  if (!body) return;
  if (cart.items.length === 0) {
    body.innerHTML = '<div class="cart-empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" data-style-key="15bdb8cb9958"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/></svg><p>Your cart is empty</p><a href="shop.html" class="btn btn-secondary btn-sm" data-style-key="84e52f08e254">Browse Products</a></div>';
    footer.style.display = 'none'; return;
  }
  body.innerHTML = cart.items.map(function(item) {
    return '<div class="cart-item"><div class="cart-item-image"><img src="' + item.image + '" alt="' + item.name + '"></div><div class="cart-item-info"><div><div class="cart-item-name">' + item.name + '</div><div class="cart-item-price">' + FormatUtil.price(item.price) + '</div></div><div data-style-key="b720f18fb904"><div class="cart-item-qty"><button class="qty-btn" data-handler-click="updateDrawerQty(\'' + item.id + '\', ' + (item.quantity - 1) + ')">-</button><span class="qty-value">' + item.quantity + '</span><button class="qty-btn" data-handler-click="updateDrawerQty(\'' + item.id + '\', ' + (item.quantity + 1) + ')">+</button></div><button class="cart-item-remove" data-handler-click="removeDrawerItem(\'' + item.id + '\')">Remove</button></div></div></div>';
  }).join('');
  var totals = Storage.getCartTotal();
  document.getElementById('drawerSubtotal').textContent = FormatUtil.price(totals.subtotal);
  document.getElementById('drawerShipping').textContent = totals.shipping === 0 ? 'Free' : FormatUtil.price(totals.shipping);
  document.getElementById('drawerTotal').textContent = FormatUtil.price(totals.total + totals.shipping);
  footer.style.display = 'block';
}

function updateDrawerQty(itemId, qty) { Storage.updateCartItem(itemId, qty); renderCartDrawer(); if (typeof renderCartPage === 'function') renderCartPage(); updateCartBadge(); }
function removeDrawerItem(itemId) { Storage.removeFromCart(itemId); renderCartDrawer(); if (typeof renderCartPage === 'function') renderCartPage(); updateCartBadge(); showToast('Item removed from cart'); }

function handleSearch(query) {
  var resultsDiv = document.getElementById('searchResults');
  if (!query || query.length < 2) { resultsDiv.innerHTML = ''; return; }
  var products = window.LensVaultProducts || [];
  var filtered = products.filter(function(p) { return p.name.toLowerCase().indexOf(query.toLowerCase()) >= 0 || p.description.toLowerCase().indexOf(query.toLowerCase()) >= 0; }).slice(0, 5);
  if (filtered.length === 0) { resultsDiv.innerHTML = '<p data-style-key="69c3b5121295">No products found</p>'; return; }
  resultsDiv.innerHTML = filtered.map(function(p) {
    return '<a href="product.html?id=' + p.id + '" data-handler-click="closeSearch()" data-style-key="619015aea712"><img src="' + (p.images && p.images[0] || '') + '" alt="' + p.name + '" data-style-key="f587c93dde50"><div><div data-style-key="68753a2886d5">' + p.name + '</div><div data-style-key="181dfa5bc616">' + FormatUtil.price(p.price) + '</div></div></a>';
  }).join('');
}
