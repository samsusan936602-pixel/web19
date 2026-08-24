/* ============================================
   LensVault — Shop Page Logic
   ============================================ */

var shopState = { category: null, subcategory: null, sort: 'featured', page: 1, limit: 24 };

function initShop() {
  var params = new URLSearchParams(window.location.search);
  shopState.category = params.get('category');
  shopState.subcategory = params.get('subcategory');
  var sortSelect = document.getElementById('sortSelect');
  if (sortSelect) { sortSelect.addEventListener('change', function() { shopState.sort = this.value; renderProducts(); }); }
  document.querySelectorAll('.filter-option input').forEach(function(cb) { cb.addEventListener('change', function() { applyFilters(); }); });
  renderProducts();
}

function applyFilters() {
  shopState.category = null; shopState.subcategory = null;
  document.querySelectorAll('.filter-option input:checked').forEach(function(cb) {
    var name = cb.getAttribute('name');
    if (name === 'category') shopState.category = cb.value;
    else if (name === 'subcategory') shopState.subcategory = cb.value;
  });
  shopState.page = 1; renderProducts();
}

async function renderProducts() {
  var products = window.LensVaultProducts || [];
  if (products.length === 0) { await new Promise(function(r) { setTimeout(r, 500); }); return renderProducts(); }

  var filtered = products.slice();
  if (shopState.category) filtered = filtered.filter(function(p) { return p.category === shopState.category; });
  if (shopState.subcategory) filtered = filtered.filter(function(p) { return p.subcategory === shopState.subcategory; });
  if (shopState.sort === 'price-asc') filtered.sort(function(a, b) { return a.price - b.price; });
  if (shopState.sort === 'price-desc') filtered.sort(function(a, b) { return b.price - a.price; });
  if (shopState.sort === 'rating') filtered.sort(function(a, b) { return (b.rating || 0) - (a.rating || 0); });

  var grid = document.getElementById('productGrid');
  var countEl = document.getElementById('productCount');
  if (countEl) countEl.textContent = filtered.length;
  if (filtered.length === 0) { grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:var(--space-4xl);color:var(--text-muted);"><p style="font-size:var(--fs-h4);">No products found</p></div>'; return; }

  var start = (shopState.page - 1) * shopState.limit;
  grid.innerHTML = filtered.slice(start, start + shopState.limit).map(function(p) { return renderProductCard(p); }).join('');
  if (AnimationUtil.revealObserver) { document.querySelectorAll('.reveal:not(.revealed)').forEach(function(el) { AnimationUtil.revealObserver.observe(el); }); }
  renderPagination(filtered.length);
}

function renderPagination(total) {
  var totalPages = Math.ceil(total / shopState.limit);
  var pag = document.getElementById('pagination'); if (!pag || totalPages <= 1) { if (pag) pag.innerHTML = ''; return; }
  var html = '';
  if (shopState.page > 1) html += '<button class="btn btn-secondary btn-sm" onclick="changePage(' + (shopState.page - 1) + ')">Prev</button>';
  for (var i = 1; i <= totalPages; i++) { html += i === shopState.page ? '<button class="btn btn-primary btn-sm">' + i + '</button>' : '<button class="btn btn-secondary btn-sm" onclick="changePage(' + i + ')">' + i + '</button>'; }
  if (shopState.page < totalPages) html += '<button class="btn btn-secondary btn-sm" onclick="changePage(' + (shopState.page + 1) + ')">Next</button>';
  pag.innerHTML = html;
}

function changePage(page) { shopState.page = page; renderProducts(); window.scrollTo({ top: 200, behavior: 'smooth' }); }
document.addEventListener('DOMContentLoaded', function() { if (document.getElementById('productGrid')) { initShop(); } });
