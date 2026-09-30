/* ============================================
   LensVault — Product Card Component
   ============================================ */

function renderProductCard(product) {
  var hasDiscount = product.compareAtPrice && product.compareAtPrice > product.price;
  var discountPercent = hasDiscount ? Math.round((1 - product.price / product.compareAtPrice) * 100) : 0;
  var badge = product.isNew ? '<span class="product-card-badge badge-new">New</span>'
    : hasDiscount ? '<span class="product-card-badge badge-sale">-' + discountPercent + '%</span>'
    : product.isBestSeller ? '<span class="product-card-badge badge-best">Best Seller</span>' : '';

  return '<div class="product-card reveal" data-handler-click="window.location.href=\'product.html?id=' + product.id + '\'">' +
    '<div class="product-card-image">' + badge +
    '<img src="' + (product.images && product.images[0] || '') + '" alt="' + product.name + '" loading="lazy">' +
    '<div class="product-card-quick-add"><button class="btn btn-primary btn-block btn-sm" data-handler-click="event.stopPropagation(); quickAddToCart(\'' + product.id + '\')">Quick Add</button></div></div>' +
    '<div class="product-card-body"><div class="product-card-category">' + FormatUtil.categoryLabel(product.subcategory || product.category) + '</div>' +
    '<h3 class="product-card-name">' + product.name + '</h3>' +
    '<div class="product-card-price"><span class="price-current">' + FormatUtil.price(product.price) + '</span>' +
    (hasDiscount ? '<span class="price-original">' + FormatUtil.price(product.compareAtPrice) + '</span>' : '') + '</div>' +
    (product.rating ? '<div class="product-card-rating"><span class="star-rating">' + FormatUtil.starRating(product.rating) + '</span><span>' + product.rating.toFixed(1) + ' (' + (product.reviewCount || 0) + ')</span></div>' : '') +
    '</div></div>';
}

function quickAddToCart(productId) {
  var product = (window.LensVaultProducts || []).find(function(p) { return p.id === productId; });
  if (!product) { showToast('Product not found', 'error'); return; }
  Storage.addToCart(product, 1);
  updateCartBadge();
  showToast(product.name + ' added to cart');
  openCartDrawer();
}
