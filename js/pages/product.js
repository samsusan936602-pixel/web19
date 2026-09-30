/* ============================================
   LensVault — Product Detail Page Logic
   ============================================ */

var currentProduct = null;
var selectedVariants = {};
var selectedQuantity = 1;
var currentImageIndex = 0;

async function loadProductDetail() {
  var params = new URLSearchParams(window.location.search);
  var productId = params.get('id');
  if (!productId) { window.location.href = 'shop.html'; return; }
  var products = window.LensVaultProducts || [];
  if (products.length === 0) { await new Promise(function(r) { setTimeout(r, 500); }); return loadProductDetail(); }
  currentProduct = products.find(function(p) { return p.id === productId; });
  if (!currentProduct) { document.getElementById('productDetailContainer').innerHTML = '<div data-style-key="744b0af3d964"><h1>Product not found</h1><a href="shop.html" class="btn btn-primary" data-style-key="64144a7a49e8">Back to Shop</a></div>'; return; }
  Storage.addRecentlyViewed(productId);
  renderProductDetail();
  loadRelatedProducts();
}

function renderProductDetail() {
  var p = currentProduct;
  var bc = document.getElementById('productBreadcrumb');
  if (bc) bc.innerHTML = '<a href="index.html">Home</a><span class="breadcrumb-separator">/</span><a href="shop.html">Shop</a><span class="breadcrumb-separator">/</span><a href="shop.html?category=' + p.category + '">' + FormatUtil.categoryLabel(p.category) + '</a><span class="breadcrumb-separator">/</span><span>' + p.name + '</span>';

  var gallery = document.getElementById('productGallery');
  if (gallery) {
    var images = p.images || [];
    gallery.innerHTML = '<div class="product-gallery-main"><img src="' + (images[0] || '') + '" alt="' + p.name + '" id="mainProductImage"></div>' +
      '<div class="product-gallery-thumbs">' + images.map(function(img, i) { return '<div class="product-gallery-thumb' + (i === 0 ? ' active' : '') + '" data-handler-click="changeMainImage(' + i + ')"><img src="' + img + '" alt="' + p.name + ' ' + (i+1) + '"></div>'; }).join('') + '</div>';
  }

  var info = document.getElementById('productInfo');
  if (info) {
    var hasDiscount = p.compareAtPrice && p.compareAtPrice > p.price;
    info.innerHTML = '<h1>' + p.name + '</h1>' +
      (p.rating ? '<div class="product-info-rating"><span class="star-rating">' + FormatUtil.starRating(p.rating) + '</span><span>' + p.rating.toFixed(1) + ' (' + (p.reviewCount || 0) + ' reviews)</span></div>' : '') +
      '<div class="product-info-price">' + FormatUtil.price(p.price) + (hasDiscount ? '<span class="original">' + FormatUtil.price(p.compareAtPrice) + '</span>' : '') + '</div>' +
      '<p class="product-info-description">' + (p.description || '') + '</p>' +
      '<div class="product-variants" id="productVariants"></div>' +
      '<div class="product-quantity"><span class="variant-group-label">Quantity</span><div class="quantity-selector"><button data-handler-click="changeQty(-1)">-</button><input type="number" id="qtyInput" value="1" min="1" data-handler-change="updateQty(this.value)"><button data-handler-click="changeQty(1)">+</button></div></div>' +
      '<div class="product-actions"><button class="btn btn-primary btn-lg btn-block magnetic-btn" data-handler-click="addProductToCart()">Add to Cart</button><button class="btn btn-secondary btn-lg" data-handler-click="toggleWishlist()" id="wishlistBtn">Save</button></div>' +
      '<div class="product-meta"><div class="product-meta-row"><span class="product-meta-label">SKU</span><span class="product-meta-value">' + (p.sku || p.id) + '</span></div>' +
      '<div class="product-meta-row"><span class="product-meta-label">Category</span><span class="product-meta-value">' + FormatUtil.categoryLabel(p.category) + '</span></div>' +
      '<div class="product-meta-row"><span class="product-meta-label">Subcategory</span><span class="product-meta-value">' + FormatUtil.categoryLabel(p.subcategory) + '</span></div>' +
      (p.specs ? p.specs.map(function(s) { return '<div class="product-meta-row"><span class="product-meta-label">' + s.label + '</span><span class="product-meta-value">' + s.value + '</span></div>'; }).join('') : '') + '</div>';

    var vc = document.getElementById('productVariants');
    if (vc && p.variants && p.variants.length > 0) {
      vc.innerHTML = p.variants.map(function(v) {
        return '<div class="variant-group"><div class="variant-group-label">' + v.name + '</div><div class="variant-options">' + v.options.map(function(opt) { return '<button class="variant-option" data-handler-click="selectVariant(\'' + v.name + '\', \'' + opt + '\', this)">' + opt + '</button>'; }).join('') + '</div></div>';
      }).join('');
    }
  }
  document.title = p.name + ' — LensVault';
}

function changeMainImage(index) {
  currentImageIndex = index;
  var images = currentProduct.images || [];
  var main = document.getElementById('mainProductImage');
  if (main && images[index]) main.src = images[index];
  document.querySelectorAll('.product-gallery-thumb').forEach(function(t, i) { t.classList.toggle('active', i === index); });
}

function selectVariant(name, value, btn) {
  selectedVariants[name] = value;
  btn.parentNode.querySelectorAll('.variant-option').forEach(function(b) { b.classList.remove('selected'); });
  btn.classList.add('selected');
}

function changeQty(delta) { var input = document.getElementById('qtyInput'); var val = parseInt(input.value) + delta; if (val < 1) val = 1; input.value = val; selectedQuantity = val; }
function updateQty(val) { selectedQuantity = Math.max(1, parseInt(val) || 1); }
function addProductToCart() { if (!currentProduct) return; Storage.addToCart(currentProduct, selectedQuantity, selectedVariants); updateCartBadge(); showToast(currentProduct.name + ' added to cart'); openCartDrawer(); }
function toggleWishlist() { if (!currentProduct) return; var added = Storage.toggleWishlist(currentProduct.id); var btn = document.getElementById('wishlistBtn'); if (btn) btn.textContent = added.includes(currentProduct.id) ? 'Saved' : 'Save'; showToast(added.includes(currentProduct.id) ? 'Added to wishlist' : 'Removed from wishlist'); }

async function loadRelatedProducts() {
  var products = window.LensVaultProducts || [];
  var related = products.filter(function(p) { return p.category === currentProduct.category && p.id !== currentProduct.id; }).slice(0, 4);
  var container = document.getElementById('relatedProducts');
  if (container) { container.innerHTML = related.map(function(p) { return renderProductCard(p); }).join(''); if (AnimationUtil.revealObserver) { document.querySelectorAll('.reveal:not(.revealed)').forEach(function(el) { AnimationUtil.revealObserver.observe(el); }); } }
}

document.addEventListener('DOMContentLoaded', function() { if (document.getElementById('productDetailContainer')) { loadProductDetail(); } });
