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
    '<button class="icon-btn" onclick="openSearch()" aria-label="Search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg></button>' +
    '<a href="login.html" class="icon-btn" aria-label="Account"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></a>' +
    '<button class="icon-btn" onclick="openCartDrawer()" aria-label="Cart" style="position:relative;"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/></svg><span class="cart-badge" style="display:none;">0</span></button>' +
    '<button class="menu-toggle" onclick="toggleMobileMenu()" aria-label="Menu"><span></span><span></span><span></span></button>' +
    '</div></div></div></header>' +
    '<div class="mobile-menu" id="mobileMenu" style="position:fixed;top:0;right:-100%;width:300px;height:100vh;background:var(--surface);z-index:var(--z-drawer);transition:right 0.3s var(--ease-out);padding:80px var(--space-xl) var(--space-xl);display:flex;flex-direction:column;gap:var(--space-lg);">' +
    '<a href="index.html" style="font-size:1.125rem;">Home</a><a href="shop.html" style="font-size:1.125rem;">Shop</a>' +
    '<a href="shop.html?category=camera-organization" style="font-size:1.125rem;">Organization</a>' +
    '<a href="shop.html?category=photo-studio" style="font-size:1.125rem;">Studio</a>' +
    '<a href="shop.html?category=travel-photography" style="font-size:1.125rem;">Travel</a>' +
    '<a href="about.html" style="font-size:1.125rem;">About</a><a href="contact.html" style="font-size:1.125rem;">Contact</a>' +
    '<hr style="border:none;border-top:1px solid var(--border);margin:var(--space-md) 0;">' +
    '<a href="login.html" style="font-size:1.125rem;">Login</a><a href="register.html" style="font-size:1.125rem;">Register</a></div>' +
    '<div class="search-modal" id="searchModal"><div class="search-modal-inner"><div class="search-input-wrap">' +
    '<svg style="position:absolute;left:1rem;top:50%;transform:translateY(-50%);width:24px;height:24px;color:var(--text-muted);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>' +
    '<input type="text" class="search-input" placeholder="Search products..." id="searchInput" oninput="handleSearch(this.value)">' +
    '<button onclick="closeSearch()" style="position:absolute;right:1rem;top:50%;transform:translateY(-50%);color:var(--text-muted);font-size:1.5rem;">&times;</button>' +
    '</div><div id="searchResults" style="max-height:400px;overflow-y:auto;"></div></div></div>' +
    '<div class="cart-drawer" id="cartDrawer"><div class="cart-drawer-header"><h3>Your Cart</h3>' +
    '<button class="icon-btn" onclick="closeCartDrawer()" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div>' +
    '<div class="cart-drawer-body" id="cartDrawerBody"></div>' +
    '<div class="cart-drawer-footer" id="cartDrawerFooter" style="display:none;"><div class="cart-summary">' +
    '<div class="cart-summary-row"><span>Subtotal</span><span id="drawerSubtotal" class="price">$0.00</span></div>' +
    '<div class="cart-summary-row"><span>Shipping</span><span id="drawerShipping">Free</span></div>' +
    '<div class="cart-summary-row total"><span>Total</span><span id="drawerTotal" class="price">$0.00</span></div></div>' +
    '<a href="cart.html" class="btn btn-secondary btn-block" style="margin-bottom:var(--space-sm);">View Cart</a>' +
    '<a href="checkout.html?v=20260928-live" class="btn btn-primary btn-block">Checkout</a></div></div>' +
    '<div class="overlay" id="overlay" onclick="closeAll()"></div><div class="toast-container"></div>';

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
    body.innerHTML = '<div class="cart-empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width:64px;height:64px;margin:0 auto var(--space-lg);opacity:0.3;"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/></svg><p>Your cart is empty</p><a href="shop.html" class="btn btn-secondary btn-sm" style="margin-top:var(--space-md);">Browse Products</a></div>';
    footer.style.display = 'none'; return;
  }
  body.innerHTML = cart.items.map(function(item) {
    return '<div class="cart-item"><div class="cart-item-image"><img src="' + item.image + '" alt="' + item.name + '"></div><div class="cart-item-info"><div><div class="cart-item-name">' + item.name + '</div><div class="cart-item-price">' + FormatUtil.price(item.price) + '</div></div><div style="display:flex;align-items:center;justify-content:space-between;"><div class="cart-item-qty"><button class="qty-btn" onclick="updateDrawerQty(\'' + item.id + '\', ' + (item.quantity - 1) + ')">-</button><span class="qty-value">' + item.quantity + '</span><button class="qty-btn" onclick="updateDrawerQty(\'' + item.id + '\', ' + (item.quantity + 1) + ')">+</button></div><button class="cart-item-remove" onclick="removeDrawerItem(\'' + item.id + '\')">Remove</button></div></div></div>';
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
  if (filtered.length === 0) { resultsDiv.innerHTML = '<p style="text-align:center;color:var(--text-muted);padding:var(--space-xl);">No products found</p>'; return; }
  resultsDiv.innerHTML = filtered.map(function(p) {
    return '<a href="product.html?id=' + p.id + '" onclick="closeSearch()" style="display:flex;gap:var(--space-md);padding:var(--space-md);border-radius:var(--radius-md);"><img src="' + (p.images && p.images[0] || '') + '" alt="' + p.name + '" style="width:50px;height:50px;border-radius:var(--radius-sm);object-fit:cover;"><div><div style="font-weight:500;color:var(--text-primary);">' + p.name + '</div><div style="font-family:var(--font-mono);color:var(--accent);font-size:var(--fs-small);">' + FormatUtil.price(p.price) + '</div></div></a>';
  }).join('');
}
